from __future__ import annotations

from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

GoalTrack = Literal[
    "placements",
    "dsa",
    "web-dev",
    "data-science",
    "aptitude",
    "competitive-exams",
    "system-design",
    "custom",
]
SkillLevel = Literal["beginner", "intermediate", "advanced"]
DifficultyLevel = Literal["foundation", "core", "advanced"]
AccentTone = Literal["blue", "purple", "magenta", "orange", "yellow"]
PlanStatus = Literal["draft", "active", "paused", "completed", "archived"]
AdjustAction = Literal["extend", "shorten", "make_harder", "add_topic"]


class GeneratedTaskSchema(BaseModel):
    """Strict Pydantic contract for LLM-generated task content (NO dates)."""

    title: str = Field(min_length=3, max_length=140)
    summary: str = Field(default="", max_length=400)
    topic_tag: str = Field(min_length=2, max_length=40)
    difficulty: DifficultyLevel = "core"
    estimated_minutes: int = Field(ge=15, le=240)
    resources: list[str] = Field(default_factory=list, max_length=6)


class GeneratedDayContentSchema(BaseModel):
    """Strict contract for one day's theme & tasks inside a generated phase chunk."""

    day_offset: int = Field(ge=0, description="0-based offset inside the phase chunk")
    theme: str = Field(min_length=3, max_length=140)
    tasks: list[GeneratedTaskSchema] = Field(default_factory=list, max_length=6)


class GeneratedPhaseChunkSchema(BaseModel):
    """Strict Pydantic contract for a single LLM-generated phase chunk."""

    phase_index: int = Field(ge=1)
    title: str = Field(min_length=3, max_length=120)
    goal: str = Field(min_length=5, max_length=300)
    summary: str = Field(default="", max_length=300)
    days: list[GeneratedDayContentSchema] = Field(default_factory=list)


class PlanCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    track: GoalTrack
    custom_track_name: str | None = Field(default=None, max_length=100)
    custom_track_description: str | None = Field(default=None, max_length=500)
    title: str | None = Field(default=None, max_length=140)
    duration_days: int = Field(ge=7, le=365)
    skill_level: SkillLevel = "intermediate"
    weekday_minutes: int = Field(default=150, ge=30, le=960)
    weekend_minutes: int = Field(default=240, ge=30, le=960)
    start_date: date | None = Field(default=None, le=date(9998, 12, 31))
    rest_weekdays: list[int] = Field(default_factory=lambda: [7])
    weak_topics: list[Annotated[str, Field(min_length=1, max_length=100)]] = Field(
        default_factory=list, max_length=20
    )
    target_outcome: str | None = Field(default=None, max_length=300)
    target_date: date | None = None
    prompt: str = Field(default="", max_length=4000)
    timezone: str = "Asia/Kolkata"

    @field_validator("rest_weekdays")
    @classmethod
    def valid_rest_days(cls, days: list[int]) -> list[int]:
        if len(days) > 6 or len(set(days)) != len(days) or any(day < 1 or day > 7 for day in days):
            raise ValueError("Choose up to six distinct ISO weekdays for rest")
        return sorted(days)


class PlanAdjustRequest(BaseModel):
    action: AdjustAction
    value: str | int
    expected_row_version: int = Field(ge=1)


class PhaseOutlineItem(BaseModel):
    phase_index: int
    start_day: int
    end_day: int
    day_count: int


class PlanOutlineResponse(BaseModel):
    duration_days: int
    start_date: date
    end_date: date
    timezone: str
    cache_key: str
    chunked_generation: bool
    phases: list[PhaseOutlineItem]


class ChunkValidationRequest(BaseModel):
    raw_json: str = Field(min_length=2, max_length=100_000)


class ChunkValidationResponse(BaseModel):
    valid: bool
    chunk: GeneratedPhaseChunkSchema | None = None
    error: str | None = None


TaskStatus = Literal["pending", "done", "skipped"]
DayState = Literal["done", "partial", "missed", "upcoming", "rest"]


class TaskContent(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=140)
    summary: str = Field(default="", max_length=400)
    topic_tag: str = Field(default="Study", min_length=1, max_length=48)
    difficulty: DifficultyLevel = "core"
    estimated_minutes: int = Field(ge=1, le=960)
    notes: str = Field(default="", max_length=2000)
    resources: list[Annotated[str, Field(max_length=500)]] = Field(
        default_factory=list, max_length=8
    )


class DraftPhase(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=120)
    goal: str = Field(default="", max_length=300)
    summary: str = Field(default="", max_length=300)
    start_day: int = Field(ge=1, le=365)
    end_day: int = Field(ge=1, le=365)
    accent: AccentTone = "blue"


class DraftDay(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    day_number: int = Field(ge=1, le=365)
    theme: str = Field(default="", max_length=140)
    target_minutes: int = Field(ge=0, le=960)
    notes: str = Field(default="", max_length=2000)
    tasks: list[TaskContent] = Field(default_factory=list, max_length=24)


class DraftContent(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=140)
    description: str = Field(default="", max_length=500)
    phases: list[DraftPhase] = Field(min_length=1, max_length=24)
    days: list[DraftDay] = Field(min_length=7, max_length=365)


class DraftData(BaseModel):
    refinement_prompt: str | None = None
    inputs: PlanCreateRequest
    content: DraftContent


class DraftResponse(DraftData):
    draft_id: UUID
    draft_version: int
    expires_at: datetime
    start_date: date
    end_date: date


class PlanCommitRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    draft_id: UUID
    draft_version: int = Field(ge=1)
    edits: DraftContent | None = None
    activate: bool = True


class DraftRefineRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    draft_id: UUID
    draft_version: int = Field(ge=1)
    edits: DraftContent
    instruction: str = Field(min_length=1, max_length=2000)


class PlanView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    track: GoalTrack
    custom_track_name: str | None
    custom_track_description: str | None
    description: str | None
    skill_level: SkillLevel
    duration_days: int
    weekday_minutes: int
    weekend_minutes: int
    start_date: date
    end_date: date
    target_outcome: str | None
    target_date: date | None
    rest_weekdays: list[int]
    weak_topics: list[str]
    status: PlanStatus
    accent: AccentTone
    version: int
    row_version: int
    source_prompt: str | None
    created_at: datetime
    updated_at: datetime


class PlanSummary(PlanView):
    completed_tasks: int
    total_tasks: int
    completion_percent: int
    current_day_number: int
    remaining_days: int


class PlanListResponse(BaseModel):
    plans: list[PlanSummary]
    next_cursor: UUID | None = None


class PhaseView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    plan_id: UUID
    phase_index: int
    title: str
    goal: str
    summary: str | None
    start_day: int
    end_day: int
    accent: AccentTone


class DayView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    plan_id: UUID
    phase_id: UUID
    day_number: int
    scheduled_date: date
    theme: str
    target_minutes: int
    is_rest_day: bool
    notes: str


class TaskView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    plan_id: UUID
    phase_id: UUID
    title: str
    summary: str
    topic_tag: str
    difficulty: DifficultyLevel
    day_number: int
    order_in_day: int
    scheduled_date: date
    estimated_minutes: int
    status: TaskStatus
    completed_at: datetime | None
    reschedule_count: int
    notes: str
    resources: list[str]


class RevisionView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    plan_id: UUID
    version: int
    prompt: str
    change_summary: str
    diff_summary: list[str]
    created_at: datetime


class RoadmapDetail(BaseModel):
    plan: PlanView
    phases: list[PhaseView]
    plan_days: list[DayView]
    tasks: list[TaskView]
    revisions: list[RevisionView]


class PlanPatch(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=1, max_length=140)
    description: str | None = Field(default=None, max_length=500)
    target_outcome: str | None = Field(default=None, max_length=300)
    target_date: date | None = None
    expected_row_version: int = Field(ge=1)


class PlanStatusPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["active", "paused", "archived"]
    expected_row_version: int = Field(ge=1)


class DayNotesPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    notes: str = Field(max_length=2000)


class TaskStatusPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: TaskStatus


class TaskRescheduleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    new_date: date


class TaskReorderRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plan_id: UUID
    scheduled_date: date
    ordered_task_ids: list[UUID] = Field(max_length=1000)


class TaskListResponse(BaseModel):
    tasks: list[TaskView]
