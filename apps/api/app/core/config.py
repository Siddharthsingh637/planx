from functools import lru_cache
from pathlib import Path
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import AnyHttpUrl, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

API_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Typed application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=(API_ROOT.parents[1] / ".env", API_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )

    app_name: str = "PlanX API"
    app_version: str = "0.1.0"
    environment: str = "development"
    default_timezone: str = "Asia/Kolkata"

    database_url: str = Field(
        default="postgresql+asyncpg://planx:planx@localhost:5432/planx", repr=False
    )
    readiness_timeout_seconds: Annotated[float, Field(gt=0, le=30)] = 3.0
    cors_origins: Annotated[list[str], Field(min_length=1, max_length=1)] = [
        "http://localhost:3000"
    ]
    session_secret: SecretStr = SecretStr("")
    oauth_google_client_id: str = ""
    oauth_google_client_secret: SecretStr = SecretStr("")
    oauth_google_redirect_uri: AnyHttpUrl = AnyHttpUrl(
        "http://localhost:8000/api/v1/auth/google/callback"
    )

    gemini_api_key: str | None = Field(default=None, repr=False)
    gemini_model: str = "gemini-2.5-flash"
    gemini_live_model: str = ""
    openrouter_api_key: SecretStr = SecretStr("")
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_model_planner: Annotated[str, Field(max_length=96)] = ""
    openrouter_model_assistant: Annotated[str, Field(max_length=96)] = ""
    ai_daily_token_limit: Annotated[int, Field(ge=1)] = 100_000

    @field_validator("cors_origins")
    @classmethod
    def validate_cors_origins(cls, origins: list[str]) -> list[str]:
        for origin in origins:
            url = urlsplit(origin)
            if (
                url.scheme not in {"http", "https"}
                or not url.hostname
                or url.username is not None
                or origin != f"{url.scheme}://{url.netloc}"
                or any(char.isspace() or char in "*\\" for char in origin)
                or (url.port is None and url.netloc.endswith(":"))
            ):
                raise ValueError("CORS_ORIGINS must contain an exact HTTP(S) origin")
        return origins

    @model_validator(mode="after")
    def validate_auth_settings(self) -> "Settings":
        secret = self.session_secret.get_secret_value()
        if (secret or self.environment == "production") and len(secret.encode()) < 32:
            raise ValueError("SESSION_SECRET must contain at least 32 bytes")
        if self.environment == "production" and (
            not self.cors_origins[0].startswith("https://")
            or (self.oauth_google_redirect_uri.scheme != "https" and self.oauth_google_client_id)
        ):
            raise ValueError("Production web and configured Google callback URLs must use HTTPS")
        return self


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
