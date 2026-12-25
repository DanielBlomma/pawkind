"""Helpers of the shelter page tests (B-75): the paths, a person, and a shelter of each status."""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.auth import review
from app.db.models import Shelter
from tests.api.login import account
from tests.api.photos import image_bytes
from tests.api.signup import new_shelter

SHELTER = "selangor-stray-care"
OTHER = "island-animal-rescue"
PERSON = {
    "name": "Nur Aisyah",
    "role": "Volunteer",
    "text": "She feeds the cats.",
    "consent": True,
    "locale": "en",
}


def page(shelter: str = SHELTER, end: str = "") -> str:
    return f"/shelters/{shelter}/page{end}"


def add(member: TestClient, shelter: str = SHELTER, **body: Any) -> Response:
    return member.post(page(shelter, "/team"), json={**PERSON, **body})


def added(member: TestClient, shelter: str = SHELTER, **body: Any) -> str:
    response = add(member, shelter, **body)
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


def photo_file(form: str = "JPEG") -> dict[str, tuple[str, bytes, str]]:
    return {"file": ("photo.jpg", image_bytes(form), "image/jpeg")}


def upload(member: TestClient, path: str, form: str = "JPEG") -> Response:
    return member.put(path, files=photo_file(form))


def set_status(engine: Engine, slug: str, status: str) -> None:
    """The review status of a test shelter. In the app, only the moderator sets it (B-26)."""
    with Session(engine) as session, session.begin():
        session.execute(update(Shelter).where(Shelter.slug == slug).values(review_status=status))


def approved_new(client: TestClient, engine: Engine) -> tuple[TestClient, str]:
    """A member of a new shelter of a sign-up that the moderator approved. It has no campaign."""
    member, slug = new_shelter(client)
    with Session(engine) as session, session.begin():
        review.approve(session, slug, account(engine, None))
    return member, slug
