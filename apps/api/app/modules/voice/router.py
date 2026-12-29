from fastapi import APIRouter, Request

from app.core.errors import ErrorResponse
from app.modules.auth.dependencies import CurrentUser, DBSession, auth_settings
from app.modules.voice.actions import propose_action
from app.modules.voice.questions import (
    VoiceAnswer,
    VoiceBriefing,
    VoiceQuestion,
    answer_question,
    briefing,
)
from app.modules.voice.service import GeminiVoice, VoiceTokenResponse, mint_voice_token

error = {"model": ErrorResponse}
router = APIRouter(
    tags=["voice"], responses={401: error, 403: error, 429: error, 502: error, 503: error}
)


@router.post("/voice/token")
async def token(
    request: Request, db: DBSession, user: CurrentUser, preview: GeminiVoice | None = None
) -> VoiceTokenResponse:
    return await mint_voice_token(
        db,
        user.id,
        auth_settings(request),
        saved_voice=user.selected_voice_name,
        wake_name=user.wake_name,
        preview=preview,
    )


@router.post("/api/v1/voice/question")
async def question(
    payload: VoiceQuestion, request: Request, db: DBSession, user: CurrentUser
) -> VoiceAnswer:
    proposal = await propose_action(db, user, payload.question)
    if isinstance(proposal, tuple):
        return VoiceAnswer(answer=proposal[0], confirmation_id=proposal[1])
    if proposal is not None:
        return VoiceAnswer(answer=proposal)
    answer = await answer_question(db, user, auth_settings(request), payload.question)
    return VoiceAnswer(answer=answer)


@router.post("/api/v1/voice/briefing")
async def quick_answers(db: DBSession, user: CurrentUser) -> VoiceBriefing:
    return await briefing(db, user)
