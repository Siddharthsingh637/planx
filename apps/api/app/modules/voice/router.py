from fastapi import APIRouter, Request

from app.core.errors import ErrorResponse
from app.modules.auth.dependencies import CurrentUser, DBSession, auth_settings
from app.modules.voice.service import VoiceTokenResponse, mint_voice_token

error = {"model": ErrorResponse}
router = APIRouter(
    tags=["voice"], responses={401: error, 403: error, 429: error, 502: error, 503: error}
)


@router.post("/voice/token")
async def token(request: Request, db: DBSession, user: CurrentUser) -> VoiceTokenResponse:
    return await mint_voice_token(db, user.id, auth_settings(request))
