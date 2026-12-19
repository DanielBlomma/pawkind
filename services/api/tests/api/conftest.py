from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.db.session import get_session
from app.main import app
from app.photos.storage import LocalStorage, get_storage
from app.seed import seed


@pytest.fixture
def media(tmp_path: Path) -> Path:
    """The photo folder of the test: the client stores the photos here, not in services/api."""
    return tmp_path / "media"


@pytest.fixture
def client(engine: Engine, media: Path) -> Iterator[TestClient]:
    """A client of the API on a new database with the demo fixtures."""
    with Session(engine) as session, session.begin():
        seed(session)

    def session_of_the_test() -> Iterator[Session]:
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = session_of_the_test
    app.dependency_overrides[get_storage] = lambda: LocalStorage(media)
    try:
        # https, because the session cookie is Secure.
        yield TestClient(app, base_url="https://testserver")
    finally:
        app.dependency_overrides.clear()
