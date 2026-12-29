from datetime import UTC, datetime, timedelta
from typing import Any, Literal, get_args
from uuid import UUID

import httpx
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.errors import APIError
from app.core.rate_limit import SlidingWindowRateLimiter
from app.models.roadmap import VoiceTokenGrant

voice_limiter = SlidingWindowRateLimiter(max_requests=5, window_seconds=3600)
preview_limiter = SlidingWindowRateLimiter(max_requests=12, window_seconds=3600)
MAX_SECONDS = 180


GeminiVoice = Literal["Aoede", "Kore", "Leda", "Zephyr", "Sulafat", "Autonoe"]
VOICE_SYSTEM = (
    "You are a friendly voice assistant named {name}. Greet the learner naturally. "
    "For every question about their data, schedule or edits, call roadmap_request once. "
    "It handles the original utterance and returns verified facts or a change to review. "
    "Read task numbers and titles accurately. Acknowledge saving only after PlanX confirms. "
    "For a proposal, ask them to say 'yes, save it' or 'no, cancel'. Keep replies brief."
)
ROADMAP_TOOL = {
    "name": "roadmap_request",
    "description": "Look up the learner's current request or prepare an edit for review.",
}


class ProviderToken(BaseModel):
    name: str = Field(min_length=1, max_length=4096)


class VoiceTokenResponse(BaseModel):
    voice: GeminiVoice
    token: str
    model: str
    grant_id: UUID
    new_session_expires_at: datetime
    expires_at: datetime
    max_session_seconds: int
    tool_declarations: list[dict[str, Any]]
    system_instruction: str


async def mint_voice_token(
    db: AsyncSession,
    owner: UUID,
    settings: Settings,
    *,
    saved_voice: str | None = None,
    wake_name: str | None = None,
    preview: GeminiVoice | None = None,
) -> VoiceTokenResponse:
    if not settings.gemini_api_key or not settings.gemini_live_model:
        raise APIError(
            503, "voice_not_configured", "Live voice is not configured. Use the text assistant."
        )
    limiter = preview_limiter if preview else voice_limiter
    allowed, wait = limiter.check(str(owner))
    if not allowed:
        raise APIError(
            429, "voice_rate_limited", f"Try requesting a voice session again in {wait} seconds."
        )
    now = datetime.now(UTC)
    seconds = 30 if preview else MAX_SECONDS
    deadline = now + timedelta(seconds=seconds)
    start_by = now + timedelta(seconds=30)
    model = "models/" + settings.gemini_live_model.removeprefix("models/")
    voice: GeminiVoice = next((v for v in get_args(GeminiVoice) if v == saved_voice), "Aoede")
    voice = preview or voice
    instruction = (
        "Say exactly: Hi! I am ready to help with your study plan."
        if preview
        else VOICE_SYSTEM.format(name=wake_name or "PlanX")
    )
    declarations = [] if preview else [ROADMAP_TOOL]
    setup: dict[str, Any] = {
        "model": model,
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}},
        },
        "outputAudioTranscription": {},
        "systemInstruction": {"parts": [{"text": instruction}]},
    }
    if declarations:
        setup["tools"] = [{"functionDeclarations": declarations}]
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
                headers={"x-goog-api-key": settings.gemini_api_key},
                json={
                    "uses": 1,
                    "expireTime": deadline.isoformat(),
                    "newSessionExpireTime": start_by.isoformat(),
                    "bidiGenerateContentSetup": setup,
                },
            )
            if response.status_code == 429:
                raise APIError(429, "voice_quota", "Gemini voice quota is currently exhausted.")
            response.raise_for_status()
            token = ProviderToken.model_validate(response.json())
    except (httpx.HTTPError, ValidationError, ValueError):
        raise APIError(
            502, "voice_unavailable", "Live voice is unavailable. Use the text assistant."
        ) from None

    async with db.begin():
        grant = VoiceTokenGrant(
            user_id=owner,
            model=model,
            new_session_expires_at=start_by,
            expires_at=deadline,
            reserved_minutes=(seconds + 59) // 60,
        )
        db.add(grant)
        await db.flush()
        return VoiceTokenResponse(
            voice=voice,
            token=token.name,
            model=model,
            grant_id=grant.id,
            new_session_expires_at=start_by,
            expires_at=deadline,
            max_session_seconds=seconds,
            tool_declarations=list(declarations),
            system_instruction=instruction,
        )
