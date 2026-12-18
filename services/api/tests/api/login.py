"""Helpers of the login tests: make an account and log in."""

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.auth.accounts import make_account

PASSWORD = "correct horse battery staple"


def account(engine: Engine, shelter: str | None, email: str | None = None) -> str:
    """Make a member of the shelter (the moderator for None) and give its email."""
    email = email or f"staff@{shelter or 'moderator'}.example"
    with Session(engine) as session, session.begin():
        make_account(session, email, PASSWORD, shelter)
    return email


def log_in(client: TestClient, email: str, password: str = PASSWORD) -> Response:
    return client.post("/auth/login", json={"email": email, "password": password})


def client_of(client: TestClient, engine: Engine, shelter: str | None) -> TestClient:
    """A new client of the same app, logged in as a new member of the shelter."""
    other = TestClient(client.app, base_url=str(client.base_url))
    assert log_in(other, account(engine, shelter)).status_code == 200
    return other
