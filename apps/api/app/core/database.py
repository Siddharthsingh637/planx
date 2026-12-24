from collections.abc import AsyncGenerator
from typing import cast

from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory
from fastapi import Request
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import API_ROOT


class Base(DeclarativeBase):
    """Base declarative class for SQLAlchemy ORM models."""


def required_schema_heads() -> frozenset[str]:
    """Return the migration heads shipped with this application."""
    revisions = frozenset(ScriptDirectory(API_ROOT / "alembic").get_heads())
    if not revisions:
        raise RuntimeError("PlanX migration revisions are missing")
    return revisions


async def get_db_session(request: Request) -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session per request."""
    factory = cast("async_sessionmaker[AsyncSession]", request.app.state.db_session_factory)
    async with factory() as session:
        yield session


async def get_database_schema_heads(session: AsyncSession) -> frozenset[str]:
    """Read the active database's Alembic revisions without writing schema."""
    connection = await session.connection()
    return await connection.run_sync(_get_current_heads)


def _get_current_heads(connection: Connection) -> frozenset[str]:
    return frozenset(MigrationContext.configure(connection).get_current_heads())
