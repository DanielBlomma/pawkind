from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.db.session import get_session
from app.events import record
from app.main import app
from app.seed import seed
from tests.api.visits import SALT


@pytest.fixture
def client(engine: Engine) -> Iterator[TestClient]:
    """A client of the API on a new database with the demo fixtures."""
    with Session(engine) as session, session.begin():
        seed(session)

    def session_of_the_test() -> Iterator[Session]:
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = session_of_the_test
    try:
        # https, because the session cookie is Secure.
        yield TestClient(app, base_url="https://testserver")
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def events(engine: Engine, monkeypatch: pytest.MonkeyPatch) -> Engine:
    """The visit event writes (B-72) go to the database of the test, with a salt."""
    monkeypatch.setattr(record, "event_engine", lambda: engine)
    monkeypatch.setenv("EVENT_IP_SALT", SALT)
    return engine
