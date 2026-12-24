"""B-119 criterion 2 (API): a donor makes an account with only an email and a password."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import Donor
from tests.api.donors import DONOR, animals, browser, sign_up
from tests.api.login import PASSWORD, account, log_in

BAD_EMAILS = ["no-at-sign", "@", "name@", "@example.com", "a b@example.com", "a@b@example.com"]
TAKEN = (409, {"detail": "An account with this email exists"})


def donors(engine: Engine) -> int:
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(Donor)) or 0


def test_the_sign_up_makes_an_active_donor_account_and_logs_it_in(client: TestClient) -> None:
    response = sign_up(client, " Donor@Example.com ")

    assert response.status_code == 201
    assert response.json() == {
        "email": DONOR,
        "role": "donor",
        "shelter_id": None,
        "shelter_name": None,
        "shelter_place": None,
        "shelter_status": None,
        "shelter_reason": None,
    }
    assert "pawkind_session" in response.cookies
    assert client.get("/auth/me").json()["role"] == "donor"
    # Active at once: no review.
    assert animals(client) == {"donations": [], "campaigns": []}


def test_the_donor_logs_in_with_the_same_login_as_the_staff(client: TestClient) -> None:
    assert sign_up(client).status_code == 201
    other = browser(client)

    assert log_in(other, DONOR, "a wrong password!").status_code == 401
    response = log_in(other, DONOR)
    assert (response.status_code, response.json()["role"]) == (200, "donor")
    assert animals(other) == {"donations": [], "campaigns": []}


def test_an_email_with_an_account_gives_a_clear_error(client: TestClient, engine: Engine) -> None:
    member = account(engine, "selangor-stray-care")
    moderator = account(engine, None)
    assert sign_up(client).status_code == 201
    for email in (member, moderator, DONOR, " DONOR@example.com"):
        response = sign_up(browser(client), email)
        assert (response.status_code, response.json()) == TAKEN, email
    assert donors(engine) == 1
    # The shelter sign-up also refuses the email of a donor.
    shelter = {"shelter_name": "Ipoh Paws", "email": DONOR, "password": PASSWORD}
    response = browser(client).post("/auth/signup", json=shelter)
    assert (response.status_code, response.json()) == TAKEN


def test_the_sign_up_needs_only_a_valid_email_and_a_password(
    client: TestClient, engine: Engine
) -> None:
    bodies = [
        {"email": DONOR, "password": "tiny-secret"},
        *({"email": email, "password": PASSWORD} for email in BAD_EMAILS),
        {"email": DONOR},
        {"email": DONOR, "password": PASSWORD, "name": "Aisyah"},
    ]
    for body in bodies:
        response = client.post("/auth/donor-signup", json=body)
        assert response.status_code == 422, body
        assert "tiny-secret" not in response.text and PASSWORD not in response.text
    assert donors(engine) == 0
