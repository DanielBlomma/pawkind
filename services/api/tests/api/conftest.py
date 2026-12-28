from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app import adoption, rate_limit
from app.db.session import get_session
from app.events import record
from app.main import app
from app.photos.storage import LocalStorage, get_storage, storage_opener
from app.seed import seed
from app.shelter_campaigns import drafts, translations
from tests.api.visits import SALT


@pytest.fixture(autouse=True)
def no_job_wait(monkeypatch: pytest.MonkeyPatch) -> None:
    """No worker runs in the API tests, so a draft request, a send and the queue do not wait for a
    job (B-81).
    """
    monkeypatch.setattr(drafts, "WAIT_SECONDS", 0.0)
    monkeypatch.setattr(translations, "WAIT_SECONDS", 0.0)


@pytest.fixture(autouse=True)
def high_rate_limits(monkeypatch: pytest.MonkeyPatch) -> None:
    """The other tests send many requests from one client. The B-33 tests set low limits."""
    monkeypatch.setattr(rate_limit, "FACTOR", 1000)


@pytest.fixture
def media(tmp_path: Path) -> Path:
    """The photo folder of the test: the client stores the photos here, not in services/api."""
    return tmp_path / "media"


@pytest.fixture
def client(engine: Engine, media: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """A client of the API on a new database with the demo fixtures.

    It has no adoption-wait model, also when ml/models has the real one. A test can set one.
    """
    monkeypatch.setattr(adoption, "MODEL", None)
    with Session(engine) as session, session.begin():
        seed(session)

    def session_of_the_test() -> Iterator[Session]:
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = session_of_the_test
    app.dependency_overrides[get_storage] = lambda: LocalStorage(media)
    app.dependency_overrides[storage_opener] = lambda: lambda: LocalStorage(media)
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
