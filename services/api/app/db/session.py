from collections.abc import Iterator
from functools import cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from app.db.settings import database_url


@cache
def engine() -> Engine:
    """One engine for the app. It connects at the first request, not at import."""
    return create_engine(database_url())


def get_session() -> Iterator[Session]:
    """A FastAPI dependency: one session for each request."""
    with Session(engine()) as session:
        yield session
