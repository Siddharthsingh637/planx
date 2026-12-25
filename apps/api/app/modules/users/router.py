from fastapi import APIRouter

from app.core.errors import ErrorResponse
from app.modules.auth.dependencies import CurrentUser, DBSession
from app.modules.users import service
from app.modules.users.schemas import (
    ActivePlanRequest,
    ActivePlanResponse,
    ProfilePatch,
    UserResponse,
    VoiceSettingsPatch,
    VoiceSettingsResponse,
)

ERROR = {"model": ErrorResponse}
router = APIRouter(
    prefix="/api/v1/users/me",
    tags=["users"],
    responses={401: ERROR, 403: ERROR, 422: ERROR},
)


@router.patch("")
async def update_profile(payload: ProfilePatch, db: DBSession, user: CurrentUser) -> UserResponse:
    return UserResponse(user=await service.update_profile(db, user.id, payload))


@router.patch("/voice-settings")
async def update_voice_settings(
    payload: VoiceSettingsPatch, db: DBSession, user: CurrentUser
) -> VoiceSettingsResponse:
    return VoiceSettingsResponse(
        voice_settings=await service.update_voice_settings(db, user.id, payload)
    )


@router.put("/active-plan", responses={404: ERROR, 409: ERROR})
async def set_active_plan(
    payload: ActivePlanRequest, db: DBSession, user: CurrentUser
) -> ActivePlanResponse:
    return ActivePlanResponse(
        active_plan_id=await service.set_active_plan(db, user.id, payload.plan_id)
    )
