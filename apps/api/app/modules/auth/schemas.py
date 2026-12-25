from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, field_validator

from app.modules.users.schemas import (
    DisplayName,
    TimezoneName,
    UserProfile,
    VoiceSettings,
    validate_timezone,
)

GoogleIntent = Literal["login", "signup"]


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: Annotated[SecretStr, Field(min_length=6, max_length=128)]


class SignupRequest(LoginRequest):
    display_name: DisplayName
    timezone: TimezoneName | None = None

    @field_validator("timezone")
    @classmethod
    def enforce_timezone(cls, value: str | None) -> str | None:
        return validate_timezone(value) if value is not None else None


class AuthSession(BaseModel):
    user: UserProfile
    active_plan_id: UUID | None
    voice_settings: VoiceSettings
    expires_at: datetime
    csrf_token: str


class GoogleCallbackQuery(BaseModel):
    code: str | None = Field(default=None, max_length=2048)
    state: str | None = Field(default=None, max_length=128)
    error: str | None = Field(default=None, max_length=128)


class GoogleAttempt(BaseModel):
    state: str
    code_verifier: str
    nonce: str
    intent: GoogleIntent


class GoogleIdentity(BaseModel):
    sub: str = Field(min_length=1, max_length=255)
    email: EmailStr
    email_verified: Literal[True]
    name: str | None = None
    picture: str | None = None
