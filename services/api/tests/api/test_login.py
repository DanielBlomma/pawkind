"""B-19: login, who am I and logout with a session cookie."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select, update

from app.db.models import LoginSession
from tests.api.login import PASSWORD, account, log_in

WRONG = (401, {"detail": "Wrong email or password"})
MEMBER = {"email": "staff@selangor-stray-care.example", "role": "shelter_member"}
SELANGOR = {
    "shelter_name": "Selangor Stray Care",
    "shelter_place": "selangor",
    "shelter_status": "approved",
    "shelter_reason": None,
}


def test_a_member_logs_in_and_out(client: TestClient, engine: Engine) -> None:
    response = log_in(client, account(engine, "selangor-stray-care"))
    me = {**MEMBER, "shelter_id": "selangor-stray-care", **SELANGOR}

    assert (response.status_code, response.json()) == (200, me)
    cookie = response.headers["set-cookie"].lower()
    for flag in ("pawkind_session=", "httponly", "secure", "samesite=lax", "path=/"):
        assert flag in cookie
    assert client.get("/auth/me").json() == me

    token = client.cookies["pawkind_session"]
    assert client.post("/auth/logout").status_code == 204
    assert client.get("/auth/me").status_code == 401
    client.cookies.set("pawkind_session", token)
    assert client.get("/auth/me").json() == {"detail": "Not logged in"}


def test_the_moderator_has_no_shelter(client: TestClient, engine: Engine) -> None:
    response = log_in(client, account(engine, None))
    me = {"email": "staff@moderator.example", "role": "moderator", "shelter_id": None}
    me |= {"shelter_name": None, "shelter_place": None, "shelter_status": None}
    me |= {"shelter_reason": None}

    assert (response.status_code, response.json()) == (200, me)
    assert client.get("/auth/me").json() == me


def test_the_email_ignores_case_and_spaces(client: TestClient, engine: Engine) -> None:
    account(engine, "selangor-stray-care")

    assert log_in(client, "  Staff@Selangor-Stray-Care.EXAMPLE ").status_code == 200


@pytest.mark.parametrize(
    ("email", "password"),
    [
        ("staff@selangor-stray-care.example", PASSWORD + "x"),
        ("staff@selangor-stray-care.example", PASSWORD.upper()),
        ("staff@selangor-stray-care.example", ""),
        ("nobody@selangor-stray-care.example", PASSWORD),
        ("staff@selangor-stray-care.example\x00", PASSWORD),
        ("", ""),
    ],
)
def test_a_wrong_email_or_password_gives_one_general_error(
    client: TestClient, engine: Engine, email: str, password: str
) -> None:
    account(engine, "selangor-stray-care")
    response = log_in(client, email, password)

    assert (response.status_code, response.json()) == WRONG
    assert "set-cookie" not in response.headers


def test_an_expired_session_is_no_login(client: TestClient, engine: Engine) -> None:
    log_in(client, account(engine, "selangor-stray-care"))
    with engine.begin() as connection:
        connection.execute(update(LoginSession).values(expires_at=LoginSession.created_at))

    assert client.get("/auth/me").status_code == 401
    assert client.get(
        "/shelters/selangor-stray-care/campaigns/bella-leg-surgery/donations"
    ).json() == {"detail": "Login required"}


def test_the_database_has_only_the_hash_of_the_token(client: TestClient, engine: Engine) -> None:
    log_in(client, account(engine, "selangor-stray-care"))
    token = client.cookies["pawkind_session"]
    with engine.connect() as connection:
        rows = [tuple(map(str, row)) for row in connection.execute(select(LoginSession))]

    assert len(rows) == 1
    assert all(token not in value for value in rows[0])


@pytest.mark.parametrize("cookie", ["", "no-such-token", "x" * 5000, "a\x00b"])
def test_an_unknown_cookie_is_no_login(client: TestClient, cookie: str) -> None:
    client.cookies.set("pawkind_session", cookie)

    assert client.get("/auth/me").status_code == 401
    assert client.post("/auth/logout").status_code == 204
