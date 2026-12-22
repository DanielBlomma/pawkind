"""B-33 criterion 1: too many logins from one client, or for one email, get 429 and no session."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select

from app.db.models import LoginSession
from tests.api.limits import WEB_SERVER, from_web, refused, set_limit
from tests.api.login import PASSWORD, account


def log_in(client: TestClient, email: str, password: str = PASSWORD, address: str = "") -> int:
    body = {"email": email, "password": password}
    headers = from_web(address) if address else {}
    return client.post("/auth/login", json=body, headers=headers).status_code


def sessions(engine: Engine) -> int:
    with engine.connect() as connection:
        return connection.scalar(select(func.count()).select_from(LoginSession)) or 0


def test_a_login_above_the_limit_of_the_address_gets_429(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "login", 2)
    one, two = account(engine, "paws-haven-kl"), account(engine, "selangor-stray-care")
    assert [log_in(client, one, "wrong password"), log_in(client, two)] == [401, 200]

    response = client.post("/auth/login", json={"email": one, "password": PASSWORD})
    assert refused(response)
    assert "set-cookie" not in response.headers
    assert sessions(engine) == 1


def test_a_login_above_the_limit_of_the_email_gets_429_from_each_address(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "login_email", 2)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    email, other = account(engine, "paws-haven-kl"), account(engine, "selangor-stray-care")
    attempts = [log_in(client, email, f"wrong {n}", f"203.0.113.{n}") for n in (1, 2)]
    assert attempts == [401, 401]

    # The correct password from a new address, also with other case and spaces in the email.
    assert log_in(client, f" {email.upper()} ", address="203.0.113.3") == 429
    assert log_in(client, other, address="203.0.113.3") == 200
    assert sessions(engine) == 1


def test_the_wait_is_the_longest_wait_of_the_full_limits(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "login", 1, seconds=60)
    set_limit(monkeypatch, "login_email", 1, seconds=900)
    email = account(engine, "paws-haven-kl")
    assert log_in(client, email) == 200

    response = client.post("/auth/login", json={"email": email, "password": PASSWORD})
    assert refused(response, longer_than=890, at_most=900)
