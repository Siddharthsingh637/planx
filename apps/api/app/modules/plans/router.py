from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.core.errors import ErrorResponse
from app.modules.auth.dependencies import CurrentUser, DBSession, auth_settings
from app.modules.plans import generation, roadmap
from app.modules.plans.schemas import (
    DraftRefineRequest,
    DraftResponse,
    PhaseOutlineItem,
    PlanCreateRequest,
    PlanOutlineResponse,
    RoadmapDetail,
)
from app.modules.plans.service import build_plan_outline

error = {"model": ErrorResponse}
router = APIRouter(
    prefix="/api/v1/plans",
    tags=["generation"],
    responses={
        401: error,
        403: error,
        404: error,
        409: error,
        422: error,
        429: error,
        502: error,
        503: error,
    },
)


class GenerationEvent(BaseModel):
    event: Literal["outline", "phase_chunk", "complete", "error"]
    data: PlanOutlineResponse | PhaseOutlineItem | DraftResponse | ErrorResponse


class RegenerateRequest(BaseModel):
    expected_row_version: int = Field(ge=1)
    prompt: str = Field(default="", max_length=2000)


@router.post("/preview-outline")
async def preview(payload: PlanCreateRequest, user: CurrentUser) -> PlanOutlineResponse:
    return build_plan_outline(roadmap.normalized_inputs(payload, user))


@router.post(
    "/generate/stream",
    response_class=StreamingResponse,
    responses={
        200: {
            "model": GenerationEvent,
            "content": {"text/event-stream": {"schema": {"type": "string"}}},
        }
    },
)
async def stream(
    payload: PlanCreateRequest,
    request: Request,
    db: DBSession,
    user: CurrentUser,
) -> StreamingResponse:
    provider = generation.OpenRouterProvider(auth_settings(request), db, user.id)
    generation.enforce_generation_limit(user)
    inputs = roadmap.normalized_inputs(payload, user)
    return StreamingResponse(
        generation.stream_draft(db, user, inputs, provider, request.state.request_id),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no"},
    )


@router.post("/refine-draft")
async def refine(
    payload: DraftRefineRequest,
    request: Request,
    db: DBSession,
    user: CurrentUser,
) -> DraftResponse:
    return await generation.refine_draft(db, user, auth_settings(request), payload)


@router.post("/{plan_id}/regenerate-remaining")
async def regenerate(
    plan_id: UUID,
    payload: RegenerateRequest,
    request: Request,
    db: DBSession,
    user: CurrentUser,
) -> RoadmapDetail:
    return await generation.regenerate(
        db,
        user,
        auth_settings(request),
        plan_id,
        payload.expected_row_version,
        payload.prompt,
    )
