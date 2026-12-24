"""B-62 criteria 1 and 2 (API part): a sign-up makes a shelter that waits for review."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import Member, Shelter
from tests.api.login import PASSWORD, account, log_in
from tests.api.signup import EMAIL, NAME, sign_up

TAKEN = (409, {"detail": "An account with this email exists"})


def counts(engine: Engine) -> tuple[int, int]:
    with Session(engine) as session:
        shelters = session.scalar(select(func.count()).select_from(Shelter))
        members = session.scalar(select(func.count()).select_from(Member))
    return shelters or 0, members or 0


def test_a_new_shelter_signs_up_and_waits_for_review(client: TestClient, engine: Engine) -> None:
    response = sign_up(client, email=" New@Happy-Tails.EXAMPLE ", name="  Happy Tails Ipoh ")

    assert response.status_code == 201
    me = response.json()
    slug = me.pop("shelter_id")
    assert slug.startswith("happy-tails-ipoh-") and len(slug) == len("happy-tails-ipoh-") + 6
    expected = {
        "email": EMAIL,
        "role": "shelter_member",
        "shelter_name": NAME,
        "shelter_place": None,
    }
    assert me == {**expected, "shelter_status": "waiting_for_review", "shelter_reason": None}
    cookie = response.headers["set-cookie"].lower()
    for flag in ("pawkind_session=", "httponly", "secure", "samesite=lax", "path=/"):
        assert flag in cookie
    assert client.get("/auth/me").json() == response.json()
    with Session(engine) as session:
        shelter = session.scalars(select(Shelter).where(Shelter.slug == slug)).one()
        member = session.scalars(select(Member).where(Member.shelter_id == shelter.id)).one()
    assert (shelter.location, shelter.is_demo) == (None, False)
    assert member.password_hash.startswith("$argon2id$")
    other = TestClient(client.app, base_url=str(client.base_url))
    assert log_in(other, EMAIL).json() == response.json()


def test_a_second_sign_up_with_the_same_email_makes_no_account(
    client: TestClient, engine: Engine
) -> None:
    assert sign_up(client).status_code == 201
    moderator = account(engine, None)
    before = counts(engine)

    for email in (EMAIL, " NEW@happy-tails.example", moderator):
        response = sign_up(client, email=email, name="Another Shelter", password=PASSWORD + "2")
        assert (response.status_code, response.json()) == TAKEN
    assert counts(engine) == before
    assert log_in(client, EMAIL, PASSWORD + "2").status_code == 401


@pytest.mark.parametrize(
    ("name", "start"),
    [
        ("x" * 200, "x" * 93 + "-"),
        ("A" * 92 + " B", "a" * 92 + "-"),
        ("Café Kucing! Ipoh", "cafe-kucing-ipoh-"),
        ("爱心之家", "shelter-"),
        ("--", "shelter-"),
    ],
)
def test_the_id_of_a_new_shelter(client: TestClient, name: str, start: str) -> None:
    response = sign_up(client, name=name)

    assert response.status_code == 201
    slug = response.json()["shelter_id"]
    assert slug.startswith(start) and len(slug) == len(start) + 6 <= 100
    assert response.json()["shelter_name"] == name


@pytest.mark.parametrize(
    "body",
    [
        {"shelter_name": NAME, "email": EMAIL, "password": "x" * 11},
        {"shelter_name": NAME, "email": EMAIL, "password": "x" * 1025},
        {"shelter_name": "   ", "email": EMAIL, "password": PASSWORD},
        {"shelter_name": "x" * 201, "email": EMAIL, "password": PASSWORD},
        {"shelter_name": "a\x00b", "email": EMAIL, "password": PASSWORD},
        {"shelter_name": NAME, "email": "no-at-sign", "password": PASSWORD},
        {"shelter_name": NAME, "email": "a\x00@b.example", "password": PASSWORD},
        {"shelter_name": NAME, "email": "a@" + "b" * 320, "password": PASSWORD},
        {"shelter_name": NAME, "email": "İ" * 160 + "@example.org", "password": PASSWORD},
        {"email": EMAIL, "password": PASSWORD},
        {"shelter_name": NAME, "email": EMAIL, "password": PASSWORD, "location": "Ipoh"},
    ],
)
def test_a_wrong_input_makes_no_account(
    client: TestClient, engine: Engine, body: dict[str, str]
) -> None:
    before = counts(engine)

    assert client.post("/auth/signup", json=body).status_code == 422
    assert counts(engine) == before
    assert "pawkind_session" not in client.cookies
