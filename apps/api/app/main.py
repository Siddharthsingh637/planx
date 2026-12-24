from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from starlette.exceptions import HTTPException

from app.api.health import router as health_router
from app.core.config import Settings, get_settings
from app.core.database import required_schema_heads
from app.core.errors import (
    APIError,
    ErrorResponse,
    handle_api_error,
    handle_http_error,
    handle_validation_error,
)
from app.core.http import HTTP_METHODS, RequestMetadataMiddleware, UnhandledErrorMiddleware


def create_app(settings: Settings | None = None) -> FastAPI:
    """Construct and configure the FastAPI application."""
    config = settings or get_settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        application.state.required_schema_heads = required_schema_heads()
        engine = create_async_engine(config.database_url, pool_pre_ping=True, hide_parameters=True)
        application.state.db_session_factory = async_sessionmaker(
            engine, expire_on_commit=False, autoflush=False
        )
        try:
            yield
        finally:
            await engine.dispose()

    app = FastAPI(
        title=config.app_name,
        version=config.app_version,
        description="PlanX N-day roadmap and voice agent API",
        lifespan=lifespan,
        exception_handlers={
            APIError: handle_api_error,
            HTTPException: handle_http_error,
            RequestValidationError: handle_validation_error,
        },
        responses={500: {"model": ErrorResponse}},
    )
    app.state.settings = config

    app.add_middleware(UnhandledErrorMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_credentials=True,
        allow_methods=sorted(HTTP_METHODS),
        allow_headers=["Content-Type", "X-CSRF-Token"],
        expose_headers=["X-Request-ID", "Retry-After"],
    )
    app.add_middleware(RequestMetadataMiddleware)

    app.include_router(health_router)
    return app


app = create_app()
