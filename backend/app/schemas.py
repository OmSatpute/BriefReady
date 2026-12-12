from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, field_validator


def nonblank(value):
    if not value.strip():
        raise ValueError("Text must contain a non-whitespace character")
    return value


Short = Annotated[str, Field(min_length=1, max_length=250), AfterValidator(nonblank)]
Text = Annotated[str, Field(min_length=1, max_length=4000), AfterValidator(nonblank)]
Priority = Literal["critical", "high", "medium", "low"]
Category = Literal["objectives", "scope", "functional", "design", "timeline", "budget",
                   "responsibilities", "acceptance", "technical"]


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class ProjectCreate(Model):
    title: Short
    request: Annotated[str, Field(min_length=1, max_length=20000), AfterValidator(nonblank)]


class Revision(Model):
    expected_revision: int = Field(ge=0)


class ClarificationDraft(Revision):
    question_id: Short
    answer: Text


class ClarificationApproval(Revision):
    clarification_id: Short
    client_confirmed: Literal[True]

    @field_validator("client_confirmed", mode="before")
    @classmethod
    def explicit_confirmation(cls, value):
        if value is not True:
            raise ValueError("Explicit client confirmation is required")
        return value


class RiskReview(Revision):
    risk_id: Short
    resolution_note: Text


class BriefEdit(Revision):
    title: Short | None = None
    notes: Annotated[str, Field(max_length=12000)] | None = None


class ScopeCheck(Model):
    proposed: Annotated[list[Text], Field(max_length=100)] | None = None


class AIRequirement(Model):
    id: Short
    title: Short
    statement: Text
    category: Category
    status: Literal["confirmed", "unclear", "missing"]
    evidence: Annotated[str, Field(max_length=4000)] | None = None
    deliverable: bool = False


class AIRisk(Model):
    id: Short
    requirement_ids: list[Short] = Field(min_length=1, max_length=30)
    type: Literal["contradiction", "timeline", "budget", "technical", "scope", "blocker", "other"]
    severity: Priority
    description: Text


class AIQuestion(Model):
    id: Short
    requirement_id: Short
    question: Text
    priority: Priority


class AIDependency(Model):
    requirement_id: Short
    affected_area: Short
    explanation: Text


class Analysis(Model):
    project_type: Short
    requirements: list[AIRequirement] = Field(max_length=100)
    risks: list[AIRisk] = Field(default_factory=list, max_length=100)
    questions: list[AIQuestion] = Field(default_factory=list, max_length=100)
    dependencies: list[AIDependency] = Field(default_factory=list, max_length=100)
