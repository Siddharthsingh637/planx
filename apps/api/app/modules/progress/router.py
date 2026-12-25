from uuid import UUID

from fastapi import APIRouter

from app.core.errors import ErrorResponse
from app.modules.auth.dependencies import CurrentUser, DBSession
from app.modules.progress.service import ProgressResponse, TodayResponse, today_plan

router = APIRouter(
    prefix="/api/v1",
    tags=["progress"],
    responses={
        401: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
    },
)


@router.get("/today")
async def today(db: DBSession, user: CurrentUser, plan_id: UUID | None = None) -> TodayResponse:
    return await today_plan(db, user, plan_id)


@router.get("/progress")
async def progress(
    db: DBSession, user: CurrentUser, plan_id: UUID | None = None
) -> ProgressResponse:
    return (await today_plan(db, user, plan_id)).progress
