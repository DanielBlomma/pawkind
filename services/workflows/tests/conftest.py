"""Each test gets a new PostgreSQL database with the migrations of services/api and one shelter.

Without DATABASE_URL the tests skip on a developer computer, but they fail in CI (CI=true).
"""

import os
import uuid
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import URL, Engine, create_engine, make_url, text

API_DIR = Path(__file__).resolve().parents[2] / "api"


@pytest.fixture
def db_url() -> Iterator[URL]:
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
    url = server.set(database=name)
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("sqlalchemy.url", url.render_as_string(False).replace("%", "%%"))
    try:
        command.upgrade(config, "head")
        yield url
    finally:
        with admin.connect() as connection:
            connection.execute(text(f'DROP DATABASE "{name}" WITH (FORCE)'))
        admin.dispose()


@pytest.fixture
def engine(db_url: URL) -> Iterator[Engine]:
    engine = create_engine(db_url)
    yield engine
    engine.dispose()


def add_shelter(engine: Engine, slug: str = "test-shelter") -> uuid.UUID:
    with engine.begin() as connection:
        shelter_id = connection.scalar(
            text(
                "INSERT INTO shelters (id, slug, name, location)"
                " VALUES (gen_random_uuid(), :slug, 'Test', 'johor') RETURNING id"
            ),
            {"slug": slug},
        )
    assert isinstance(shelter_id, uuid.UUID)
    return shelter_id


@pytest.fixture
def shelter(engine: Engine) -> uuid.UUID:
    return add_shelter(engine)
