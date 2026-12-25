import os
from collections.abc import AsyncIterator
from uuid import uuid4

import pytest
from alembic.config import Config
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy.engine import Connection, make_url
from sqlalchemy.ext.asyncio import AsyncEngine, async_sessionmaker, create_async_engine
from sqlalchemy.schema import CreateSchema, DropSchema

from alembic import command
from app.core.config import API_ROOT, Settings
from app.main import create_app

WEB_ORIGIN = "https://web.planx.test"
API_ORIGIN = "https://api.planx.test"


@pytest.fixture
async def test_database() -> AsyncIterator[AsyncEngine]:
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        pytest.skip("Set TEST_DATABASE_URL to run PostgreSQL integration tests.")
    if make_url(url).database == make_url(Settings().database_url).database:
        pytest.fail("TEST_DATABASE_URL must name a separate test database.")

    schema = f"planx_test_{uuid4().hex}"
    admin = create_async_engine(url, hide_parameters=True)
    engine = create_async_engine(
        url, hide_parameters=True, connect_args={"server_settings": {"search_path": schema}}
    )

    def migrate(connection: Connection) -> None:
        config = Config(API_ROOT / "alembic.ini")
        config.attributes["connection"] = connection
        command.upgrade(config, "head")

    try:
        async with admin.begin() as connection:
            await connection.execute(CreateSchema(schema))
        async with engine.begin() as connection:
            await connection.run_sync(migrate)
        yield engine
    finally:
        await engine.dispose()
        async with admin.begin() as connection:
            await connection.execute(DropSchema(schema, cascade=True, if_exists=True))
        await admin.dispose()


@pytest.fixture
async def auth_app(test_database: AsyncEngine) -> AsyncIterator[FastAPI]:
    app = create_app(Settings(_env_file=None, cors_origins=[WEB_ORIGIN]))
    async with app.router.lifespan_context(app):
        app.state.db_session_factory = async_sessionmaker(
            test_database, expire_on_commit=False, autoflush=False
        )
        yield app


@pytest.fixture
async def auth_client(auth_app: FastAPI) -> AsyncIterator[AsyncClient]:
    async with AsyncClient(
        transport=ASGITransport(app=auth_app), base_url=API_ORIGIN, headers={"Origin": WEB_ORIGIN}
    ) as client:
        yield client
