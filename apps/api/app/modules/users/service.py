from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import APIError
from app.models import User
from app.modules.users import repository
from app.modules.users.schemas import ProfilePatch, UserProfile, VoiceSettings, VoiceSettingsPatch


async def _lock_user(db: AsyncSession, user_id: UUID) -> User:
    user = await repository.lock_user(db, user_id)
    if user is None:
        raise APIError(401, "authentication_required", "Sign in to continue.")
    return user


async def update_profile(db: AsyncSession, user_id: UUID, patch: ProfilePatch) -> UserProfile:
    async with db.begin():
        user = await _lock_user(db, user_id)
        if patch.display_name is not None:
            user.display_name = patch.display_name
        if patch.timezone is not None:
            user.timezone = patch.timezone
        return UserProfile.model_validate(user)


async def update_voice_settings(
    db: AsyncSession, user_id: UUID, patch: VoiceSettingsPatch
) -> VoiceSettings:
    async with db.begin():
        user = await _lock_user(db, user_id)
        if patch.tts_enabled is not None:
            user.tts_enabled = patch.tts_enabled
        if patch.speech_rate is not None:
            user.speech_rate = patch.speech_rate
        if "wake_name" in patch.model_fields_set:
            user.wake_name = patch.wake_name
        if "selected_voice_name" in patch.model_fields_set:
            user.selected_voice_name = patch.selected_voice_name
        return VoiceSettings.model_validate(user)


async def set_active_plan(db: AsyncSession, user_id: UUID, plan_id: UUID) -> UUID:
    async with db.begin():
        plan = await repository.lock_owned_plan(db, user_id, plan_id)
        if plan is None:
            raise APIError(404, "not_found", "That plan was not found.")
        if plan.status == "archived":
            raise APIError(409, "plan_archived", "An archived plan cannot be selected.")
        user = await _lock_user(db, user_id)
        user.active_plan_id = plan.id
        return plan.id


async def change_plan_selection(
    db: AsyncSession, user_id: UUID, selected: UUID | None, *, only_if: UUID | None = None
) -> None:
    """Set the preference inside the caller's roadmap transaction."""
    user = await _lock_user(db, user_id)
    if only_if is None or user.active_plan_id == only_if:
        user.active_plan_id = selected
