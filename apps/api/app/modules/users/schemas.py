from datetime import datetime
from typing import Annotated
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

DisplayName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
SpeechRate = Annotated[float, Field(ge=0.7, le=1.5)]
VoiceName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
TimezoneName = Annotated[str, StringConstraints(min_length=1, max_length=64)]


def validate_timezone(value: str) -> str:
    try:
        ZoneInfo(value)
    except (ZoneInfoNotFoundError, ValueError):
        raise ValueError("Use an IANA timezone such as Asia/Kolkata") from None
    return value


class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    display_name: str
    avatar_url: str | None
    timezone: str
    created_at: datetime


class VoiceSettings(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tts_enabled: bool
    speech_rate: float
    wake_name: str | None
    selected_voice_name: str | None


class ProfilePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    display_name: DisplayName | None = None
    timezone: TimezoneName | None = None

    @field_validator("display_name", "timezone")
    @classmethod
    def require_value(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("Omit unchanged fields")
        return value

    @field_validator("timezone")
    @classmethod
    def enforce_timezone(cls, value: str) -> str:
        return validate_timezone(value)


class VoiceSettingsPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tts_enabled: bool | None = None
    speech_rate: SpeechRate | None = None
    selected_voice_name: VoiceName | None = None
    wake_name: (
        Annotated[
            str,
            StringConstraints(
                strip_whitespace=True,
                min_length=2,
                max_length=32,
                pattern=r"^[a-zA-Z]+( [a-zA-Z]+){0,2}$",
            ),
        ]
        | None
    ) = None

    @field_validator("tts_enabled", "speech_rate")
    @classmethod
    def require_value(cls, value: bool | float | None) -> bool | float:
        if value is None:
            raise ValueError("Omit unchanged fields")
        return value


class UserResponse(BaseModel):
    user: UserProfile


class VoiceSettingsResponse(BaseModel):
    voice_settings: VoiceSettings


class ActivePlanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plan_id: UUID


class ActivePlanResponse(BaseModel):
    active_plan_id: UUID
