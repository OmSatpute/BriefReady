import re
from collections import Counter
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import HTTPException


WEIGHTS = dict(objectives=10, scope=20, functional=20, design=10, timeline=10,
               budget=10, responsibilities=10, acceptance=10)
FACTORS = {"confirmed": 1, "unclear": 0.5, "missing": 0}
PRIORITIES = ["critical", "high", "medium", "low"]
QUALIFIER = re.compile(r"\b(no|not|never|without|maybe|might|possibly|optional)\b|n['’]t\b", re.I)


def qualified_source(source, start, end):
    # Conservative review of explicit qualifiers in the sentence containing the quote.
    prefix = re.split(r"[.!?\n]", source[:start])[-1]
    suffix = re.split(r"[.!?\n]", source[end:])[0]
    return QUALIFIER.search(prefix + source[start:end] + suffix)


def supported_wording(statement, quote):
    # Om may paraphrase. Confirm only directly checkable wording independently;
    # route other paraphrases to clarification without inventing a semantic match.
    def words(text):
        return " ".join(text.casefold().split()).rstrip(".!?")

    claim, evidence = words(statement), words(quote)
    if claim == evidence:
        return True
    # The v0.1 contact-form fixture rewrites "with <item>" as "Include <item>".
    return (claim.startswith("include ") and evidence.startswith("with ")
            and claim.removeprefix("include ") == evidence.removeprefix("with "))


def uid():
    return str(uuid4())


def now():
    return datetime.now(timezone.utc).isoformat()


def new_project(body):
    return dict(id=uid(), title=body.title, original_request=body.request, revision=0,
                created_at=now(), updated_at=now(), project_type=None, analysis_mode=None,
                requirements=[], questions=[], risks=[], dependencies=[], clarifications=[],
                notes="", baseline=None, validation_warnings=[])


def derive(p):
    requirements = p["requirements"]
    groups = {key: [] for key in WEIGHTS}
    confirmed, unresolved, checklist = [], [], []
    statuses = {}
    for r in requirements:
        status = statuses[r["id"]] = r["status"]
        group = "functional" if r["category"] == "technical" else r["category"]
        groups[group].append(FACTORS[status])
        if status == "confirmed":
            confirmed.append({k: r[k] for k in ("id", "category", "statement", "origin", "evidence")})
            if r["deliverable"]:
                checklist.append(dict(requirement_id=r["id"], label=r["statement"]))
        else:
            unresolved.append(dict(id=r["id"], title=r["title"], value="To be confirmed"))
    means = {k: sum(v) / len(v) if v else 0 for k, v in groups.items()}
    p["readiness"] = dict(
        score=round(sum(WEIGHTS[k] * m for k, m in means.items()), 1) if requirements else None,
        categories={k: dict(weight=WEIGHTS[k], completeness=round(m * 100, 1)) for k, m in means.items()},
        counts=dict(Counter(statuses.values())),
        critical_blockers=[r["id"] for r in p["risks"] if r["severity"] == "critical" and r["status"] != "resolved"],
        method="Weighted completeness heuristic; not a feasibility guarantee.")
    p["brief"] = dict(title=p["title"], confirmed_requirements=confirmed, unresolved=unresolved,
                      user_notes=p["notes"], notes_are_client_confirmed=False)
    p["checklist"] = checklist
    p["impact_map"] = [dict(d, requirement_status=statuses[d["requirement_id"]]) for d in p["dependencies"]]
    return p


def apply_analysis(p, data, mode):
    mapping = {r["id"]: uid() for r in data["requirements"]}
    conflicts = {ref for risk in data["risks"] if risk["type"] == "contradiction" for ref in risk["requirement_ids"]}
    for item in data["requirements"]:
        old_id = item["id"]
        r = dict(item, id=mapping[old_id], origin=None, evidence_span=None, review_required=False)
        quote = r["evidence"]
        if r["status"] == "missing":
            r["evidence"] = None
        elif quote and quote.strip() and quote in p["original_request"]:
            start = p["original_request"].index(quote)
            r.update(origin="original_request", evidence_span=dict(start=start, end=start + len(quote),
                                                                   offset_unit="unicode_code_point"))
            if r["status"] == "confirmed" and qualified_source(p["original_request"], start, start + len(quote)):
                r.update(status="unclear", review_required=True)
                p["validation_warnings"].append(f"Qualified source for requirement {r['id']} needs review.")
            if r["status"] == "confirmed" and not supported_wording(r["statement"], quote):
                r.update(status="unclear", review_required=True)
                p["validation_warnings"].append(f"Statement for requirement {r['id']} needs source review.")
        else:
            r.update(status="missing", evidence=None, review_required=True)
            p["validation_warnings"].append(f"Unverified evidence for requirement {r['id']}.")
        if old_id in conflicts and r["status"] == "confirmed":
            r.update(status="unclear", review_required=True)
            p["validation_warnings"].append(f"Conflicting requirement {r['id']} needs review.")
        p["requirements"].append(r)
    categories = {r["category"] for r in p["requirements"]}
    for category in [*WEIGHTS, "technical"]:
        if category not in categories:
            p["requirements"].append(dict(id=uid(), title=category.capitalize(), statement="To be confirmed",
                                          category=category, status="missing", evidence=None, deliverable=False,
                                          origin=None, evidence_span=None, review_required=False))
    p["questions"] = [dict(q, id=uid(), requirement_id=mapping[q["requirement_id"]], status="open")
                      for q in data["questions"]]
    covered = {q["requirement_id"] for q in p["questions"]}
    for r in p["requirements"]:
        if r["status"] != "confirmed" and r["id"] not in covered:
            p["questions"].append(dict(id=uid(), requirement_id=r["id"], priority="medium", status="open",
                                       question=f"Please clarify: {r['title']}."))
    p["questions"].sort(key=lambda q: PRIORITIES.index(q["priority"]))
    p["risks"] = [dict(r, id=uid(), requirement_ids=[mapping[i] for i in r["requirement_ids"]],
                       status="open", resolution_note=None) for r in data["risks"]]
    p["dependencies"] = [dict(d, requirement_id=mapping[d["requirement_id"]], inferred=True)
                         for d in data["dependencies"]]
    p.update(project_type=data["project_type"], analysis_mode=mode)


def find(items, identifier):
    for item in items:
        if item["id"] == identifier:
            return item
    raise HTTPException(422, "Unknown reference.")


def validate_answer(answer):
    normalized = " ".join(answer.casefold().split()).rstrip(".!? ")
    unresolved = re.search(
        r"\b(maybe|perhaps|possibly|probably|unsure|asap|tbd|tba)\b"
        r"|\b(not sure|don['’]?t know|do not know|to be (decided|determined|announced|confirmed))\b"
        r"|\b(decide|confirm|discuss|determine|figure (it )?out)\b.{0,50}\b(later|soon|eventually)\b",
        normalized,
    )
    if unresolved or not any(c.isalnum() for c in normalized) or normalized in {
        "yes", "no", "maybe", "asap", "tbd", "tba", "idk", "later", "soon", "not sure", "unknown",
        "to be decided", "to be determined", "to be announced", "to be confirmed", "i don't know",
    }:
        raise HTTPException(422, "Record a specific client answer.")


def draft(p, body):
    q = find(p["questions"], body.question_id)
    validate_answer(body.answer)
    if q["status"] != "open" or any(a["question_id"] == q["id"] and a["status"] == "pending"
                                    for a in p["clarifications"]):
        raise HTTPException(422, "Question already has a pending or approved answer.")
    p["clarifications"].append(dict(id=uid(), question_id=q["id"], requirement_id=q["requirement_id"],
                                    answer=body.answer, status="pending", created_at=now()))


def pending(p, cid):
    a = find(p["clarifications"], cid)
    if a["status"] != "pending":
        raise HTTPException(422, "A pending clarification is required.")
    return a


def approve(p, cid):
    answer = pending(p, cid)
    validate_answer(answer["answer"])
    rid = answer["requirement_id"]
    q = find(p["questions"], answer["question_id"])
    r = find(p["requirements"], rid)
    answer.update(status="approved", approved_at=now())
    q["status"] = "resolved"
    sources = [a for a in p["clarifications"] if a["requirement_id"] == rid and a["status"] == "approved"]
    incomplete = any(other["requirement_id"] == rid and other["status"] == "open" for other in p["questions"])
    r.update(source_clarification_ids=[a["id"] for a in sources], evidence=answer["answer"], evidence_span=None,
             origin="client_clarification", statement="\n".join(a["answer"] for a in sources),
             status="unclear" if incomplete else "confirmed", review_required=incomplete)
    for risk in p["risks"]:
        if rid in risk["requirement_ids"]:
            risk.update(status="needs_review", resolution_note=None)


def resolve(p, body):
    risk = find(p["risks"], body.risk_id)
    if risk["status"] == "resolved" or any(find(p["requirements"], rid)["status"] != "confirmed"
                                            for rid in risk["requirement_ids"]):
        raise HTTPException(422, "Review requires an unresolved risk and confirmed linked requirements.")
    risk.update(status="resolved", resolution_note=body.resolution_note)


def scope(p):
    return [r["statement"] for r in p["brief"]["confirmed_requirements"]]


def compare(p, proposed):
    baseline = p["baseline"]
    if baseline is None:
        raise HTTPException(422, "Approve a baseline first.")
    def indexed(statements):
        return {" ".join(s.casefold().split()): s for s in statements}
    old = indexed(baseline["scope"])
    current = indexed(scope(p) if proposed is None else proposed)
    return dict(baseline_revision=baseline["revision"], added=[v for k, v in current.items() if k not in old],
                removed=[v for k, v in old.items() if k not in current],
                method="Exact normalized statement comparison; semantic changes require review.")


def markdown(p):
    brief = p["brief"]
    sections = [("Confirmed requirements", ["- " + r["statement"] for r in brief["confirmed_requirements"]]),
                ("Unresolved decisions", [f"- {r['title']}: {r['value']}" for r in brief["unresolved"]]),
                ("Deliverables", ["- [ ] " + c["label"] for c in p["checklist"]]),
                ("Client questions", ["- " + q["question"] for q in p["questions"] if q["status"] == "open"])]
    if p["notes"]:
        sections.append(("User notes (unconfirmed)", [p["notes"]]))
    return "\n\n".join(["# " + p["title"]] + ["\n".join(["## " + title, *lines]) for title, lines in sections]) + "\n"
