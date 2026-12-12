import httpx
from fastapi import HTTPException
from pydantic import ValidationError

from app import config
from app.schemas import Analysis


def fetch(request):
    mode = config.AI_MODE
    if mode == "demo":
        if request != config.contract("fixtures/sample-request.json")["request"]:
            raise HTTPException(503, "Demo mode accepts only the labelled synthetic request.")
        payload = config.contract("sample-ai-response.json")
    elif mode == "http" and config.AI_ENDPOINT:
        headers = {"Authorization": f"Bearer {config.AI_TOKEN}"} if config.AI_TOKEN else {}
        try:
            response = httpx.post(config.AI_ENDPOINT, json={"request": request},
                                  headers=headers, timeout=config.AI_TIMEOUT_SECONDS)
            response.raise_for_status()
            payload = response.json()
        except httpx.HTTPStatusError as error:
            if error.response.status_code == 502:
                raise HTTPException(502, "Invalid analysis service response.") from None
            raise HTTPException(503, "Analysis service unavailable.") from None
        except httpx.HTTPError:
            raise HTTPException(503, "Analysis service unavailable.") from None
        except (ValueError, UnicodeError):
            raise HTTPException(502, "Invalid analysis service response.") from None
    else:
        raise HTTPException(503, "Analysis service is not configured.")
    try:
        analysis = Analysis.model_validate(payload)
    except ValidationError:
        raise HTTPException(502, "Invalid analysis schema.") from None
    ids = [item.id for item in [*analysis.requirements, *analysis.questions, *analysis.risks]]
    requirements = {item.id for item in analysis.requirements}
    references = [item.requirement_id for item in [*analysis.questions, *analysis.dependencies]]
    references.extend(ref for risk in analysis.risks for ref in risk.requirement_ids)
    if not requirements or len(set(ids)) != len(ids) or set(references) - requirements:
        raise HTTPException(502, "Invalid analysis identifiers or references.")
    return analysis.model_dump()
