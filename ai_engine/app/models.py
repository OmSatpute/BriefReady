"""Strict Pydantic representation of the shared AI analysis contract."""

from __future__ import annotations

from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, model_validator


ShortText = Annotated[str, Field(min_length=1, max_length=250)]
LongText = Annotated[str, Field(min_length=1, max_length=4000)]


class Category(StrEnum):
    OBJECTIVES = "objectives"
    SCOPE = "scope"
    FUNCTIONAL = "functional"
    DESIGN = "design"
    TIMELINE = "timeline"
    BUDGET = "budget"
    RESPONSIBILITIES = "responsibilities"
    ACCEPTANCE = "acceptance"
    TECHNICAL = "technical"


class RequirementStatus(StrEnum):
    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"


class Severity(StrEnum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class RiskType(StrEnum):
    CONTRADICTION = "contradiction"
    TIMELINE = "timeline"
    BUDGET = "budget"
    TECHNICAL = "technical"
    SCOPE = "scope"
    BLOCKER = "blocker"
    OTHER = "other"


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    @model_validator(mode="after")
    def reject_blank_strings(self) -> "StrictModel":
        for name, value in self.__dict__.items():
            if isinstance(value, str) and not value.strip():
                raise ValueError(f"{name} must not be blank")
        return self


class Requirement(StrictModel):
    id: ShortText
    title: ShortText
    statement: LongText
    category: Category
    status: RequirementStatus
    evidence: Annotated[str, Field(max_length=4000)] | None = None
    deliverable: bool = False


class Risk(StrictModel):
    id: ShortText
    requirement_ids: Annotated[list[ShortText], Field(min_length=1, max_length=30)]
    type: RiskType
    severity: Severity
    description: LongText


class Question(StrictModel):
    id: ShortText
    requirement_id: ShortText
    question: LongText
    priority: Severity


class Dependency(StrictModel):
    requirement_id: ShortText
    affected_area: ShortText
    explanation: LongText


class Analysis(StrictModel):
    project_type: ShortText
    requirements: Annotated[list[Requirement], Field(min_length=1, max_length=100)]
    risks: Annotated[list[Risk], Field(max_length=100)] = Field(default_factory=list)
    questions: Annotated[list[Question], Field(max_length=100)] = Field(default_factory=list)
    dependencies: Annotated[list[Dependency], Field(max_length=100)] = Field(default_factory=list)

    @model_validator(mode="after")
    def local_integrity(self) -> "Analysis":
        ids = [r.id for r in self.requirements]
        if len(ids) != len(set(ids)):
            raise ValueError("requirement IDs must be unique")

        all_ids = ids + [item.id for item in self.risks] + [item.id for item in self.questions]
        if len(all_ids) != len(set(all_ids)):
            raise ValueError("all local IDs must be unique within the analysis")

        known_ids = set(ids)
        for risk in self.risks:
            if len(risk.requirement_ids) != len(set(risk.requirement_ids)):
                raise ValueError("risk requirement_ids must not contain duplicates")
            if not set(risk.requirement_ids).issubset(known_ids):
                raise ValueError("risk references an unknown requirement")
        for question in self.questions:
            if question.requirement_id not in known_ids:
                raise ValueError("question references an unknown requirement")
        for dependency in self.dependencies:
            if dependency.requirement_id not in known_ids:
                raise ValueError("dependency references an unknown requirement")

        normalized_questions = [" ".join(q.question.casefold().split()) for q in self.questions]
        if len(normalized_questions) != len(set(normalized_questions)):
            raise ValueError("questions must not be duplicates")
        return self

    def validate_evidence(self, source: str) -> None:
        for requirement in self.requirements:
            if requirement.status in (RequirementStatus.CONFIRMED, RequirementStatus.UNCLEAR):
                if not requirement.evidence or requirement.evidence not in source:
                    raise ValueError(
                        f"requirement {requirement.id!r} lacks an exact source quotation"
                    )
            elif requirement.evidence is not None:
                raise ValueError(f"missing requirement {requirement.id!r} must have null evidence")

        for item in [*self.risks, *self.questions, *self.dependencies]:
            text_fields = ("description",) if isinstance(item, Risk) else (
                ("question",) if isinstance(item, Question) else ("affected_area", "explanation")
            )
            for field_name in text_fields:
                if not getattr(item, field_name).strip():
                    raise ValueError(f"{field_name} must not be blank")
