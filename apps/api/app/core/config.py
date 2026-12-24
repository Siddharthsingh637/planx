from functools import lru_cache
from pathlib import Path
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import Field, field_validator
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

    gemini_api_key: str | None = Field(default=None, repr=False)
    gemini_model: str = "gemini-2.5-flash"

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


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
