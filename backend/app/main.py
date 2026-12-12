from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.security import HTTPAuthorizationCredentials

from app import auth, config, db
from app.schemas import (BriefEdit, ClarificationApproval, ClarificationDraft, ProjectCreate,
                         Revision, RiskReview, ScopeCheck)
from app.services import ai, domain


@asynccontextmanager
async def lifespan(app):
    db.metadata.create_all(db.engine)
    yield


app = FastAPI(title="BriefReady Intelligence API", version="0.1.0", lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def validation_error(request, error):
    # Retain actionable field errors without echoing passwords or client text.
    return JSONResponse(status_code=422, content={"detail": [
        {key: item[key] for key in ("type", "loc", "msg")}
        for item in error.errors()
    ]})

app.add_middleware(CORSMiddleware, allow_origins=config.ORIGINS,
                   allow_methods=["GET", "POST", "PATCH", "DELETE"],
                   allow_headers=["Authorization", "Content-Type"])
bearer = auth.bearer


def workspace(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
    if credentials is None:
        raise HTTPException(401, "Sign in to access your workspace.")
    return auth.resolve_session(credentials.credentials)



Workspace = Annotated[str, Depends(workspace)]
router = APIRouter(prefix="/api/v1/projects")


@app.get("/health")
def health():
    return {"status": "ok", "ai_mode": config.AI_MODE}


@app.get("/api/v1/sample")
def sample():
    return config.contract("fixtures/sample-request.json")


@router.get("")
def projects(owner: Workspace):
    return db.listing(owner)


@router.post("", status_code=201)
def create(body: ProjectCreate, owner: Workspace):
    return db.save(domain.derive(domain.new_project(body)), owner)


@router.get("/{pid}")
def project(pid: str, owner: Workspace):
    return db.load(pid, owner)


State = Annotated[dict, Depends(project)]


def check_revision(p, expected):
    if p["revision"] != expected:
        raise HTTPException(409, db.STALE)


def commit(p, owner, body):
    check_revision(p, body.expected_revision)
    p.update(revision=p["revision"] + 1, updated_at=domain.now())
    return db.save(domain.derive(p), owner, body.expected_revision)


@router.delete("/{pid}", status_code=204)
def delete(pid: str, owner: Workspace):
    db.remove(pid, owner)
    return Response(status_code=204)


@router.post("/{pid}/analyze")
def analyze(body: Revision, p: State, owner: Workspace):
    check_revision(p, body.expected_revision)
    if p["analysis_mode"] is not None:
        raise HTTPException(409, "Project already analyzed.")
    data = ai.fetch(p["original_request"])
    domain.apply_analysis(p, data, config.AI_MODE)
    return commit(p, owner, body)


@router.get("/{pid}/requirements")
def requirements(p: State):
    return p["requirements"]


@router.get("/{pid}/readiness")
def readiness(p: State):
    return p["readiness"]


@router.get("/{pid}/risks")
def risks(p: State):
    return p["risks"]


@router.get("/{pid}/impact-map")
def impact(p: State):
    return p["impact_map"]


@router.get("/{pid}/clarifications")
def clarifications(p: State):
    return dict(questions=p["questions"], answers=p["clarifications"])


@router.post("/{pid}/clarifications")
def add_answer(body: ClarificationDraft, p: State, owner: Workspace):
    check_revision(p, body.expected_revision)
    domain.draft(p, body)
    return commit(p, owner, body)


@router.post("/{pid}/clarifications/approve")
def approve(body: ClarificationApproval, p: State, owner: Workspace):
    check_revision(p, body.expected_revision)
    domain.approve(p, body.clarification_id)
    return commit(p, owner, body)


@router.post("/{pid}/clarifications/{cid}/withdraw")
def withdraw(pid: str, cid: str, body: Revision, owner: Workspace):
    p = db.load(pid, owner)
    check_revision(p, body.expected_revision)
    domain.pending(p, cid)["status"] = "withdrawn"
    return commit(p, owner, body)


@router.post("/{pid}/risks/resolve")
def resolve_risk(body: RiskReview, p: State, owner: Workspace):
    check_revision(p, body.expected_revision)
    domain.resolve(p, body)
    return commit(p, owner, body)


@router.get("/{pid}/brief")
def brief(p: State):
    return p["brief"]


@router.patch("/{pid}/brief")
def edit_brief(body: BriefEdit, p: State, owner: Workspace):
    check_revision(p, body.expected_revision)
    edits = body.model_dump(exclude_none=True, exclude={"expected_revision"})
    if not edits:
        raise HTTPException(422, "Supply a title or notes.")
    p.update(edits)
    return commit(p, owner, body)


@router.get("/{pid}/checklist")
def checklist(p: State):
    return p["checklist"]


@router.post("/{pid}/baseline")
def baseline(body: Revision, p: State, owner: Workspace):
    check_revision(p, body.expected_revision)
    confirmed = domain.scope(p)
    if not confirmed:
        raise HTTPException(422, "Confirmed scope is required.")
    p["baseline"] = dict(revision=p["revision"] + 1, scope=confirmed, approved_at=domain.now())
    return commit(p, owner, body)


@router.post("/{pid}/scope-check")
def scope(body: ScopeCheck, p: State):
    return domain.compare(p, body.proposed)


@router.get("/{pid}/versions")
def versions(pid: str, owner: Workspace):
    return db.history(pid, owner)


@router.get("/{pid}/versions/{revision}")
def version(pid: str, revision: int, owner: Workspace):
    return db.history(pid, owner, revision)


@router.get("/{pid}/export", response_class=PlainTextResponse)
def export(p: State):
    return PlainTextResponse(domain.markdown(p),
                    headers={"Content-Disposition": f'attachment; filename="brief-{p["id"]}.md"'})


app.include_router(router)
app.include_router(auth.router)
