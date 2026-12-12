from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from uuid import UUID

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, func, select

from app import config, db
from app.main import app
from app.schemas import Analysis
from app.services import ai

BASE = "/api/v1/projects"
SAMPLE = config.contract("fixtures/sample-request.json")["request"]


@pytest.fixture
def client(tmp_path, monkeypatch):
    engine = create_engine("sqlite:///" + (tmp_path / "test.db").as_posix())
    event.listen(engine, "connect", db.enable_foreign_keys)
    monkeypatch.setattr(db, "engine", engine)
    monkeypatch.setattr(config, "AI_MODE", "demo")
    with TestClient(app) as c:
        reply = c.post("/api/v1/auth/register", json={"email":"fixture@example.test","password":"fixture password"})
        c.headers["Authorization"] = "Bearer " + reply.json()["access_token"]
        yield c
    engine.dispose()


def create(c, request=SAMPLE):
    response = c.post(BASE, json={"title": "Sample website", "request": request})
    assert response.status_code == 201
    return response.json()


def analyzed(c):
    p = create(c)
    return c.post(BASE + "/" + p["id"] + "/analyze", json={"expected_revision": 0}).json()


def fixture(name):
    return config.contract("fixtures/" + name + ".json")


def test_local_account_lifecycle(client):
    auth = "/api/v1/auth/"
    creds = {"email":"Yash@example.test", "password":"test example password"}
    created = client.post(auth + "register", json=creds)
    assert created.status_code == 201
    token = created.json()["access_token"]
    client.headers["Authorization"] = "Bearer " + token
    project = create(client)
    assert client.get(BASE + "/" + project["id"]).status_code == 200
    assert client.post(auth + "logout").status_code == 204
    assert client.get(BASE).status_code == 401
    assert client.post(auth + "register", json=creds).status_code == 409
    assert client.post(auth + "login", json=dict(creds, password="incorrect password")).status_code == 401
    logged = client.post(auth + "login", json=dict(creds, email="YASH@example.test"))
    assert logged.status_code == 200 and logged.json()["access_token"] != token
    client.headers["Authorization"] = "Bearer " + logged.json()["access_token"]
    assert client.get(BASE + "/" + project["id"]).status_code == 200
    other = client.post(auth + "register", json=dict(creds, email="other@example.test"))
    client.headers["Authorization"] = "Bearer " + other.json()["access_token"]
    assert client.get(BASE + "/" + project["id"]).status_code == 404


def assert_fixture(actual, expected, ids):
    if isinstance(expected, dict):
        assert actual.keys() == expected.keys()
        for k, value in expected.items():
            if k.endswith("_at"):
                assert datetime.fromisoformat(actual[k]).tzinfo
            else:
                assert_fixture(actual[k], value, ids)
    elif isinstance(expected, list):
        assert len(expected) == len(actual)
        for a, e in zip(actual, expected):
            assert_fixture(a, e, ids)
    elif isinstance(expected, str) and len(expected) == 36 and expected.count("-") == 4:
        UUID(actual)
        if expected not in ids:
            assert actual not in ids.values()
        assert ids.setdefault(expected, actual) == actual
    else:
        assert actual == expected


def test_fixture_workflow(client):
    ids = {}
    p = create(client)
    url = BASE + "/" + p["id"]
    assert_fixture(p, fixture("project-created"), ids)
    assert client.get("/health").json() == fixture("health")
    assert client.get("/api/v1/sample").json() == fixture("sample-request")

    def mutate(path, name, fields):
        nonlocal p
        response = client.post(url + path, json=dict(expected_revision=p["revision"], **fields))
        assert response.status_code == 200, response.text
        p = response.json()
        assert_fixture(p, fixture(name), ids)

    mutate("/analyze", "project-analyzed", {})
    assert client.post(url + "/analyze", json={"expected_revision": 1}).status_code == 409
    mutate("/clarifications", "clarification-pending",
           dict(question_id=p["questions"][0]["id"], answer="Deliver by 20 December 2026"))
    mutate("/clarifications/approve", "clarification-approved",
           dict(clarification_id=p["clarifications"][0]["id"], client_confirmed=True))
    mutate("/risks/resolve", "risk-resolved",
           dict(risk_id=p["risks"][0]["id"], resolution_note="Synthetic example: deadline reviewed."))
    mutate("/baseline", "baseline-approved", {})
    assert_fixture(client.get(BASE).json(), fixture("project-list"), ids)
    assert_fixture(client.get(url + "/versions").json(), fixture("versions"), ids)
    assert_fixture(client.get(url + "/versions/1").json(), fixture("project-analyzed"), ids)
    compare = client.post(url + "/scope-check", json={"proposed": p["baseline"]["scope"] + ["Add payment gateway"]})
    assert compare.json() == fixture("scope-comparison")
    stale = client.patch(url + "/brief", json={"expected_revision": 1, "notes": "Stale"})
    assert stale.status_code == 409 and stale.json() == fixture("stale-revision-error")
    for field in ("requirements", "readiness", "risks", "brief", "checklist", "impact-map"):
        assert client.get(url + "/" + field).json() == p[field.replace("-", "_")]
    assert client.get(url + "/clarifications").json() == dict(questions=p["questions"], answers=p["clarifications"])
    export = client.get(url + "/export")
    assert "attachment" in export.headers["content-disposition"]
    assert export.text.rstrip() == (config.DOCS / "fixtures/export-example.md").read_text().rstrip()
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404
    with db.engine.connect() as conn:
        assert conn.scalar(select(func.count()).select_from(db.snapshots)) == 0


def test_isolation(client):
    url = BASE + "/" + create(client)["id"]
    client.headers["Authorization"] = "Bearer " + "b" * 32
    assert client.get(BASE).status_code == 401
    other = client.post("/api/v1/auth/register", json={"email":"other@example.test","password":"test password"})
    client.headers["Authorization"] = "Bearer " + other.json()["access_token"]
    assert client.get(BASE).json() == []
    assert client.get(url + "/versions/0").status_code == 404
    assert client.delete(url).status_code == 404
    del client.headers["Authorization"]
    assert client.get(url).status_code == 401
    assert client.get("/health").status_code == 200


def test_concurrent_updates(client):
    url = BASE + "/" + create(client)["id"]
    def edit(note):
        return client.patch(url + "/brief", json={"expected_revision": 0, "notes": note}).status_code
    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(edit, ["first", "second"])) == [200, 409]
    assert len(client.get(url + "/versions").json()) == 2
    p = client.get(url).json()
    assert p["brief"]["user_notes"] == p["notes"]
    assert p["brief"]["confirmed_requirements"] == []


def test_clarification_controls(client):
    p = analyzed(client)
    url = BASE + "/" + p["id"]
    q = p["questions"][0]["id"]
    for qid, answer in [(q, "maybe"), ("unknown", "Ship on Friday")]:
        assert client.post(url + "/clarifications", json=dict(expected_revision=1, question_id=qid, answer=answer)).status_code == 422
    assert client.post(url + "/risks/resolve", json=dict(expected_revision=1, risk_id=p["risks"][0]["id"],
                                                          resolution_note="Reviewed")).status_code == 422
    p = client.post(url + "/clarifications", json=dict(expected_revision=1, question_id=q, answer="Ship on Friday")).json()
    cid = p["clarifications"][0]["id"]
    assert client.post(url + "/clarifications/approve", json=dict(expected_revision=2, clarification_id=cid,
                                                                  client_confirmed=False)).status_code == 422
    p = client.post(url + f"/clarifications/{cid}/withdraw", json={"expected_revision": 2}).json()
    assert p["clarifications"][0]["status"] == "withdrawn"
    assert p["readiness"]["score"] == 40
    assert client.post(url + "/clarifications/approve", json=dict(expected_revision=3, clarification_id=cid,
                                                                  client_confirmed=True)).status_code == 422


def fake_http(monkeypatch, callback):
    monkeypatch.setattr(config, "AI_MODE", "http")
    monkeypatch.setattr(config, "AI_ENDPOINT", "http://analysis.test/analyze")
    monkeypatch.setattr(ai.httpx, "post", callback)


@pytest.mark.parametrize("failure", ["network", "json", "extra", "reference", "duplicate", "empty"])
def test_failed_analysis_preserves_revision(client, monkeypatch, failure):
    def response(url, **kwargs):
        if failure == "network":
            raise httpx.ConnectError("Offline")
        args = dict(request=httpx.Request("POST", url))
        if failure == "json":
            return httpx.Response(200, content=b"{", **args)
        data = config.contract("sample-ai-response.json")
        if failure == "extra":
            data["extra"] = 12
        if failure == "reference":
            data["dependencies"][0]["requirement_id"] = "absent"
        if failure == "duplicate":
            data["questions"][0]["id"] = data["requirements"][0]["id"]
        if failure == "empty":
            data["requirements"] = []
        return httpx.Response(200, json=data, **args)
    fake_http(monkeypatch, response)
    url = BASE + "/" + create(client)["id"]
    result = client.post(url + "/analyze", json={"expected_revision": 0})
    assert result.status_code == (503 if failure == "network" else 502)
    assert client.get(url).json()["revision"] == 0
    assert len(client.get(url + "/versions").json()) == 1


def test_http_evidence_and_multiple_questions(client, monkeypatch):
    original = "  🌎 " + SAMPLE + "  "
    def response(url, **kwargs):
        assert kwargs["json"] == {"request": original}
        data = config.contract("sample-ai-response.json")
        data["requirements"][1]["evidence"] = "imaginary quote"
        data["risks"].append(dict(id="conflict", requirement_ids=["r1"], type="contradiction",
                                  severity="high", description="Needs review"))
        data["questions"].append(dict(id="q4", requirement_id="r4", priority="high", question="Which timezone?"))
        return httpx.Response(200, json=data, request=httpx.Request("POST", url))
    fake_http(monkeypatch, response)
    url = BASE + "/" + create(client, original)["id"]
    p = client.post(url + "/analyze", json={"expected_revision": 0}).json()
    r = p["requirements"][0]
    assert r["evidence_span"]["start"] == original.index(r["evidence"])
    assert r["status"] == "unclear" and r["review_required"]
    assert p["requirements"][1]["origin"] is None and p["checklist"] == []
    deadline = p["requirements"][3]["id"]
    for q in [q for q in p["questions"] if q["requirement_id"] == deadline]:
        p = client.post(url + "/clarifications", json=dict(expected_revision=p["revision"],
                        question_id=q["id"], answer="Friday" if q["priority"] == "critical" else "UTC")).json()
        p = client.post(url + "/clarifications/approve", json=dict(expected_revision=p["revision"],
                        clarification_id=p["clarifications"][-1]["id"], client_confirmed=True)).json()
        assert p["requirements"][3]["status"] == ("unclear" if q["priority"] == "critical" else "confirmed")
    assert len(p["requirements"][3]["source_clarification_ids"]) == 2


def test_published_contract(client):
    spec = client.get("/openapi.json").json()
    baseline = config.contract("openapi.json")
    assert spec == baseline
    assert spec["paths"].keys() == baseline["paths"].keys()
    for path, methods in baseline["paths"].items():
        assert spec["paths"][path].keys() == methods.keys()
        for method, operation in methods.items():
            actual = spec["paths"][path][method]
            for k in ("operationId", "parameters", "requestBody", "security"):
                assert actual.get(k) == operation.get(k), (path, k)
            assert actual["responses"].keys() == operation["responses"].keys()
    for name, schema in baseline["components"]["schemas"].items():
        if name not in {"ValidationError", "HTTPValidationError"}:
            assert spec["components"]["schemas"][name] == schema
    assert Analysis.model_json_schema() == config.contract("ai-analysis.schema.json")
    assert client.get("/docs").status_code == 200


def test_input_and_demo_limits(client):
    for body in [{"title": " ", "request": SAMPLE}, {"title": "test", "request": "x"*20001}]:
        assert client.post(BASE, json=body).status_code == 422
    p = create(client, "Another client request")
    url = BASE + "/" + p["id"]
    assert client.post(url + "/analyze", json={"expected_revision": 0}).status_code == 503
    assert client.post(url + "/scope-check", json={}).status_code == 422
    assert client.post(url + "/baseline", json={"expected_revision": 0}).status_code == 422


def test_snapshot_failure_rolls_back_project(client):
    url = BASE + "/" + create(client)["id"]
    def interrupt_snapshot(conn, cursor, statement, parameters, context, executemany):
        if statement.startswith("INSERT INTO snapshots"):
            raise RuntimeError("Simulated snapshot failure")
    event.listen(db.engine, "before_cursor_execute", interrupt_snapshot)
    try:
        with pytest.raises(RuntimeError, match="Simulated snapshot failure"):
            client.patch(url + "/brief", json=dict(expected_revision=0, notes="Interrupted"))
    finally:
        event.remove(db.engine, "before_cursor_execute", interrupt_snapshot)
    assert client.get(url).json()["notes"] == ""
    assert client.get(url).json()["revision"] == 0
    assert len(client.get(url + "/versions").json()) == 1


def test_negated_quote_and_absent_categories(client, monkeypatch):
    data = {"project_type": "website", "requirements": [
        dict(id="r", title="Contact form", statement="Include a contact form",
             category="functional", status="confirmed", evidence="a contact form", deliverable=True)]}
    def response(url, **kwargs):
        return httpx.Response(200, json=data, request=httpx.Request("POST", url))
    fake_http(monkeypatch, response)
    url = BASE + "/" + create(client, "Do not build a contact form.")["id"]
    p = client.post(url + "/analyze", json={"expected_revision": 0}).json()
    assert p["requirements"][0]["review_required"]
    assert p["readiness"]["counts"] == {"unclear": 1, "missing": 8}
    assert len(p["questions"]) == 9 and p["checklist"] == []


def test_unrelated_statement_cannot_use_real_quote(client, monkeypatch):
    def response(url, **kwargs):
        data = config.contract("sample-ai-response.json")
        data["requirements"][0]["statement"] = "Include an online payment gateway"
        return httpx.Response(200, json=data, request=httpx.Request("POST", url))
    fake_http(monkeypatch, response)
    p = analyzed(client)
    req = p["requirements"][0]
    assert req["status"] == "unclear" and req["review_required"]
    assert all(item["requirement_id"] != req["id"] for item in p["checklist"])
    assert any(q["requirement_id"] == req["id"] for q in p["questions"])


@pytest.mark.parametrize("answer", ["To be decided", "  To  be determined! ", "Soon", "---",
                                   "Maybe we can decide later", "We will confirm it later",
                                   "Perhaps use blue", "The deadline is to be confirmed"])
def test_placeholder_deadlines_cannot_be_approved(client, answer):
    p = analyzed(client)
    url = BASE + "/" + p["id"]
    response = client.post(url + "/clarifications", json=dict(expected_revision=p["revision"],
                           question_id=p["questions"][0]["id"], answer=answer))
    assert response.status_code == 422
    assert client.get(url).json() == p


def test_password_validation_does_not_echo_credentials(client):
    response = client.post("/api/v1/auth/register", json={"email": "invalid", "password": "!Q7"})
    assert response.status_code == 422
    assert "!Q7" not in response.text
    assert all(set(error) == {"type", "loc", "msg"} for error in response.json()["detail"])


def test_old_pending_vague_answer_cannot_be_approved(client):
    from app.services import domain
    p = analyzed(client)
    p["clarifications"] = [dict(id="old", question_id=p["questions"][0]["id"],
                               requirement_id=p["questions"][0]["requirement_id"],
                               answer="Maybe we can decide later", status="pending")]
    from fastapi import HTTPException
    with pytest.raises(HTTPException) as error:
        domain.approve(p, "old")
    assert error.value.status_code == 422
    assert p["clarifications"][0]["status"] == "pending"
