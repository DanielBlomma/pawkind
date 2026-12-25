"""B-19: the shelter scope for each role, also for a change (POST). No database is necessary."""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.auth.schemas import Me
from app.auth.scope import ShelterScope, current_me

scoped = FastAPI()


@scoped.get("/shelters/{shelter_id}/things")
@scoped.post("/shelters/{shelter_id}/things")
def things(shelter: ShelterScope) -> str:
    return shelter


NO_SHELTER = {
    "shelter_name": None,
    "shelter_place": None,
    "shelter_status": None,
    "shelter_reason": None,
}
MEMBER_A = Me(
    email="a@a.example", role="shelter_member", shelter_id="selangor-stray-care", **NO_SHELTER
)
DEMO_MEMBER = Me(
    email="d@d.example", role="shelter_member", shelter_id="paws-haven-kl", **NO_SHELTER
)
MODERATOR = Me(email="m@m.example", role="moderator", shelter_id=None, **NO_SHELTER)
OK, LOGIN, NO = 200, 401, 403
NO_ACCESS = "No access to this shelter"


@pytest.mark.parametrize(
    ("me", "method", "shelter", "status"),
    [
        (None, "GET", "paws-haven-kl", OK),
        (None, "POST", "paws-haven-kl", LOGIN),
        (None, "GET", "selangor-stray-care", LOGIN),
        (None, "POST", "selangor-stray-care", LOGIN),
        (None, "GET", "no-such-shelter", LOGIN),
        (MEMBER_A, "GET", "selangor-stray-care", OK),
        (MEMBER_A, "POST", "selangor-stray-care", OK),
        (MEMBER_A, "GET", "paws-haven-kl", OK),
        (MEMBER_A, "POST", "paws-haven-kl", NO),
        (MEMBER_A, "GET", "island-animal-rescue", NO),
        (MEMBER_A, "POST", "island-animal-rescue", NO),
        (MEMBER_A, "GET", "no-such-shelter", NO),
        (MEMBER_A, "GET", "SELANGOR-STRAY-CARE", NO),
        (DEMO_MEMBER, "POST", "paws-haven-kl", OK),
        (DEMO_MEMBER, "POST", "selangor-stray-care", NO),
        (MODERATOR, "GET", "paws-haven-kl", OK),
        (MODERATOR, "POST", "paws-haven-kl", NO),
        (MODERATOR, "GET", "selangor-stray-care", NO),
    ],
)
def test_the_scope(me: Me | None, method: str, shelter: str, status: int) -> None:
    scoped.dependency_overrides[current_me] = lambda: me
    try:
        response = TestClient(scoped).request(method, f"/shelters/{shelter}/things")
    finally:
        scoped.dependency_overrides.clear()

    expected = {OK: shelter, LOGIN: {"detail": "Login required"}, NO: {"detail": NO_ACCESS}}
    assert (response.status_code, response.json()) == (status, expected[status])
