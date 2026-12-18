"""Each database test gets a new, empty PostgreSQL database on the DATABASE_URL server.

Without DATABASE_URL the tests skip on a developer computer, but they fail in CI (CI=true),
so that they never skip in CI.
"""

import os
import uuid
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import URL, Engine, create_engine, make_url, text

API_DIR = Path(__file__).resolve().parents[1]


def alembic_config(url: URL) -> Config:
    config = Config(str(API_DIR / "alembic.ini"))
    # The config file uses % for interpolation, so a % in the password must be %%.
    config.set_main_option("sqlalchemy.url", url.render_as_string(False).replace("%", "%%"))
    return config


@pytest.fixture
def empty_db() -> Iterator[URL]:
    raw = os.environ.get("DATABASE_URL")
    if not raw:
        if os.environ.get("CI"):
            pytest.fail("Set DATABASE_URL: the database tests must not skip in CI.")
        pytest.skip("Set DATABASE_URL to run the database tests.")
    server = make_url(raw)
    name = f"pawkind_test_{uuid.uuid4().hex[:12]}"
    admin = create_engine(server, isolation_level="AUTOCOMMIT")
    with admin.connect() as connection:
        connection.execute(text(f'CREATE DATABASE "{name}"'))
    try:
        yield server.set(database=name)
    finally:
        with admin.connect() as connection:
            connection.execute(text(f'DROP DATABASE "{name}" WITH (FORCE)'))
        admin.dispose()


@pytest.fixture
def migrated_db(empty_db: URL) -> URL:
    command.upgrade(alembic_config(empty_db), "head")
    return empty_db


@pytest.fixture
def engine(migrated_db: URL) -> Iterator[Engine]:
    engine = create_engine(migrated_db)
    yield engine
    engine.dispose()
