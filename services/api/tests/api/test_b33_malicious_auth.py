"""B-33: malicious text in the login and the sign-up. The API refuses it with a clear 4xx, or keeps
it exactly. No other data changes, and the API never gives 500.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.auth.passwords import normal_email
from tests.api.login import PASSWORD, account, log_in
from tests.api.malicious import ALL, HEADER, KEPT, LARGE, NUL, REFUSED, diff, refused, snapshot
from tests.api.signup import EMAIL, sign_up

SHELTER = "selangor-stray-care"
# A password has 12 characters or more.
PAD = "Pad-to-12-characters "
NEW_SHELTER = {"shelters": "+1", "members": "+1", "login_sessions": "+1"}


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_login_refuses_a_malicious_email(client: TestClient, engine: Engine, value: str) -> None:
    account(engine, SHELTER)
    before = snapshot(engine)

    refused(log_in(client, value), 422 if value is LARGE else 401)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_login_refuses_a_malicious_password(client: TestClient, engine: Engine, value: str) -> None:
    email = account(engine, SHELTER)
    before = snapshot(engine)

    refused(log_in(client, email, value), 422 if value is LARGE else 401)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", HEADER.values(), ids=HEADER.keys())
def test_a_malicious_session_cookie_is_no_login(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)
    client.cookies.set("pawkind_session", value)

    refused(client.get("/auth/me"), 401)
    assert client.post("/auth/logout").status_code == 204

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", KEPT.values(), ids=KEPT.keys())
def test_signup_keeps_a_malicious_shelter_name(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    response = sign_up(client, name=value)

    assert response.status_code == 201, response.text
    assert response.json()["shelter_name"] == value
    assert client.get("/auth/me").json()["shelter_name"] == value
    assert diff(before, snapshot(engine)) == NEW_SHELTER


@pytest.mark.parametrize("value", KEPT.values(), ids=KEPT.keys())
def test_signup_keeps_a_malicious_email_in_its_normal_form(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)
    email = f"{value}@shelter.example"

    response = sign_up(client, email=email)

    assert response.status_code == 201, response.text
    assert client.get("/auth/me").json()["email"] == normal_email(email)
    assert diff(before, snapshot(engine)) == NEW_SHELTER


@pytest.mark.parametrize("value", KEPT.values(), ids=KEPT.keys())
def test_signup_keeps_a_malicious_password(client: TestClient, engine: Engine, value: str) -> None:
    before = snapshot(engine)

    response = sign_up(client, password=PAD + value)

    assert response.status_code == 201, response.text
    assert diff(before, snapshot(engine)) == NEW_SHELTER
    other = TestClient(client.app, base_url=str(client.base_url))
    assert log_in(other, EMAIL, PAD + value).status_code == 200
    assert log_in(other, EMAIL, PAD).status_code == 401


@pytest.mark.parametrize("field", ["shelter_name", "email"])
@pytest.mark.parametrize("value", REFUSED.values(), ids=REFUSED.keys())
def test_signup_refuses_nul_and_large_text(
    client: TestClient, engine: Engine, field: str, value: str
) -> None:
    before = snapshot(engine)
    body = {"name": value} if field == "shelter_name" else {"email": f"{value}@shelter.example"}

    refused(sign_up(client, **body), 422)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", [PAD + NUL, LARGE], ids=["nul", "large"])
def test_signup_with_a_nul_or_large_password(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    response = sign_up(client, password=value)

    if value is LARGE:
        refused(response, 422)
        assert diff(before, snapshot(engine)) == {}
    else:
        assert response.status_code == 201, response.text
        assert log_in(client, EMAIL, value).status_code == 200
        assert diff(before, snapshot(engine)) == {**NEW_SHELTER, "login_sessions": "+2"}


def test_signup_refuses_a_malicious_email_without_at(client: TestClient, engine: Engine) -> None:
    before = snapshot(engine)

    refused(sign_up(client, email=f"{PASSWORD}' OR '1'='1"), 422)

    assert diff(before, snapshot(engine)) == {}
