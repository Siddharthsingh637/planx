from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Path, Query, Response

from app.core.errors import APIError, ErrorResponse
from app.modules.auth.dependencies import CurrentUser, DBSession
from app.modules.plans import roadmap
from app.modules.plans.schemas import (
    DayNotesPatch,
    DayView,
    DraftData,
    DraftResponse,
    PlanAdjustRequest,
    PlanCommitRequest,
    PlanCreateRequest,
    PlanListResponse,
    PlanPatch,
    PlanStatus,
    PlanStatusPatch,
    PlanView,
    RoadmapDetail,
    TaskContent,
    TaskListResponse,
    TaskReorderRequest,
    TaskRescheduleRequest,
    TaskStatusPatch,
    TaskView,
)
from app.modules.users.schemas import ActivePlanResponse
from app.modules.users.service import set_active_plan

error = {"model": ErrorResponse}
router = APIRouter(
    prefix="/api/v1",
    tags=["roadmaps"],
    responses={401: error, 403: error, 404: error, 409: error, 422: error},
)
DayNumber = Annotated[int, Path(ge=1, le=365)]


@router.get("/plans")
async def list_plans(
    db: DBSession,
    user: CurrentUser,
    status: PlanStatus | None = None,
    cursor: UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> PlanListResponse:
    return await roadmap.list_roadmaps(db, user, status, cursor, limit)


@router.post("/plans/drafts", status_code=201)
async def manual_draft(
    payload: PlanCreateRequest, db: DBSession, user: CurrentUser
) -> DraftResponse:
    inputs = roadmap.normalized_inputs(payload, user)
    return await roadmap.store_draft(
        db, user.id, DraftData(inputs=inputs, content=roadmap.manual_content(inputs))
    )


@router.post("/plans", status_code=201)
async def save_plan(payload: PlanCommitRequest, db: DBSession, user: CurrentUser) -> RoadmapDetail:
    return await roadmap.commit_draft(db, user, payload)


@router.get("/plans/{plan_id}")
async def get_plan(plan_id: UUID, db: DBSession, user: CurrentUser) -> RoadmapDetail:
    return await roadmap.get_detail(db, user.id, plan_id)


@router.patch("/plans/{plan_id}")
async def update_plan(
    plan_id: UUID, payload: PlanPatch, db: DBSession, user: CurrentUser
) -> RoadmapDetail:
    return await roadmap.patch_plan(db, user.id, plan_id, payload)


@router.post("/plans/{plan_id}/activate")
async def activate(plan_id: UUID, db: DBSession, user: CurrentUser) -> ActivePlanResponse:
    return ActivePlanResponse(active_plan_id=await set_active_plan(db, user.id, plan_id))


@router.patch("/plans/{plan_id}/status")
async def status(
    plan_id: UUID, payload: PlanStatusPatch, db: DBSession, user: CurrentUser
) -> PlanView:
    return await roadmap.update_status(db, user.id, plan_id, payload)


@router.post("/plans/{plan_id}/duplicate", status_code=201)
async def duplicate(plan_id: UUID, db: DBSession, user: CurrentUser) -> RoadmapDetail:
    return await roadmap.duplicate(db, user, plan_id)


@router.post("/plans/{plan_id}/adjust")
async def adjust(
    plan_id: UUID, payload: PlanAdjustRequest, db: DBSession, user: CurrentUser
) -> RoadmapDetail:
    if payload.action not in {"extend", "shorten"} or not isinstance(payload.value, int):
        raise APIError(422, "invalid_adjustment", "Choose a new duration for the roadmap.")
    return await roadmap.resize(
        db, user.id, plan_id, payload.value, payload.action, payload.expected_row_version
    )


@router.patch("/plans/{plan_id}/days/{day_number}/notes")
async def notes(
    plan_id: UUID,
    day_number: DayNumber,
    payload: DayNotesPatch,
    db: DBSession,
    user: CurrentUser,
) -> DayView:
    return await roadmap.change_notes(db, user.id, plan_id, day_number, payload.notes)


@router.post("/plans/{plan_id}/days/{day_number}/tasks", status_code=201)
async def add_task(
    plan_id: UUID,
    day_number: DayNumber,
    payload: TaskContent,
    db: DBSession,
    user: CurrentUser,
) -> TaskView:
    return await roadmap.add_task(db, user.id, plan_id, day_number, payload)


@router.patch("/tasks/{task_id}/status")
async def task_status(
    task_id: UUID, payload: TaskStatusPatch, db: DBSession, user: CurrentUser
) -> TaskView:
    return await roadmap.set_task_status(db, user.id, task_id, payload.status)


@router.post("/tasks/{task_id}/reschedule")
async def reschedule(
    task_id: UUID, payload: TaskRescheduleRequest, db: DBSession, user: CurrentUser
) -> TaskView:
    return await roadmap.reschedule_task(db, user.id, task_id, payload.new_date)


@router.post("/tasks/reorder")
async def reorder(
    payload: TaskReorderRequest, db: DBSession, user: CurrentUser
) -> TaskListResponse:
    return TaskListResponse(
        tasks=await roadmap.reorder(
            db, user.id, payload.plan_id, payload.scheduled_date, payload.ordered_task_ids
        )
    )


@router.delete("/tasks/{task_id}", status_code=204)
async def delete_task(task_id: UUID, db: DBSession, user: CurrentUser) -> Response:
    await roadmap.delete_task(db, user.id, task_id)
    return Response(status_code=204)
