from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "PlanX API"
    app_version: str = "0.1.0"
    environment: str = "development"
    default_timezone: str = "Asia/Kolkata"

    database_url: str = "postgresql+asyncpg://planx:planx@localhost:5432/planx"
    cors_origins: list[str] = ["http://localhost:3000"]

    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.5-flash"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
