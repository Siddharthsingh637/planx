from datetime import date, datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.modules.plans.schemas import AdjustAction, GoalTrack

ToolName = Literal[
    "get_today_plan",
    "get_progress",
    "mark_done",
    "rename_task",
    "reschedule_task",
    "explain_topic",
    "switch_plan",
    "create_plan_from_prompt",
    "adjust_plan",
]


class ToolArgs(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class TodayArgs(ToolArgs):
    target_date: date | None = None


class ProgressArgs(ToolArgs):
    plan_id: UUID | None = None


class MarkArgs(ToolArgs):
    task_id: UUID


class RenameArgs(MarkArgs):
    title: str = Field(min_length=3, max_length=140)


class MoveArgs(MarkArgs):
    new_date: date


class ExplainArgs(ToolArgs):
    topic: str = Field(min_length=1, max_length=100)


class SwitchArgs(ProgressArgs):
    query: str | None = Field(default=None, min_length=1, max_length=140)


class CreateArgs(ToolArgs):
    prompt: str = Field(min_length=2, max_length=4000)
    track: GoalTrack | None = None
    duration_days: Annotated[int, Field(ge=7, le=365)] | None = None


class AdjustArgs(ToolArgs):
    plan_id: UUID
    action: AdjustAction
    value: str | int = ""


class AssistantTurn(ToolArgs):
    message: str = Field(min_length=1, max_length=4000)
    active_plan_id: UUID | None = None


class Confirmation(BaseModel):
    id: UUID
    kind: Literal[
        "mark_done",
        "rename_task",
        "reschedule_task",
        "switch_plan",
        "adjust_plan",
        "create_plan_draft",
    ]
    title: str
    summary: str
    before_label: str
    after_label: str
    status: Literal["pending", "confirmed", "dismissed"] = "pending"
    task_id: UUID | None = None
    today_task_ids: list[UUID] | None = Field(default=None, min_length=1, max_length=2)
    plan_id: UUID | None = None
    row_version: int | None = None
    new_date: date | None = None
    action: AdjustAction | None = None
    value: str | int | None = None
    draft: CreateArgs | None = None


class AssistantMessageView(BaseModel):
    id: UUID
    role: Literal["user", "assistant"]
    content: str
    spoken_summary: str | None
    rich_details: list[str]
    created_at: datetime
    confirmation: Confirmation | None


class TurnResponse(BaseModel):
    user_message: AssistantMessageView
    assistant_message: AssistantMessageView


class AssistantHistory(BaseModel):
    messages: list[AssistantMessageView]


class ConfirmationDecision(ToolArgs):
    decision: Literal["confirmed", "dismissed"]


class ToolResult(BaseModel):
    data: dict[str, Any] | None = None
    confirmation: Confirmation | None = None
    message: AssistantMessageView | None = None
