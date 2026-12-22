"""Helpers of the donor account tests (B-119)."""

import uuid
from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import DonationSimulation, Donor
from tests.api.login import PASSWORD

DONOR = "donor@example.com"


def browser(client: TestClient) -> TestClient:
    """A new client of the same app, with no cookie: another browser."""
    return TestClient(client.app, base_url=str(client.base_url))


def sign_up(who: TestClient, email: str = DONOR, password: str = PASSWORD) -> Response:
    return who.post("/auth/donor-signup", json={"email": email, "password": password})


def donor_of(client: TestClient, email: str = DONOR) -> TestClient:
    """A new browser, logged in to a new donor account."""
    who = browser(client)
    assert sign_up(who, email).status_code == 201
    return who


def claim(who: TestClient, reference: object, token: object) -> Response:
    body = {"reference": str(reference), "claim_token": str(token)}
    return who.post("/donor/claims", json=body)


def animals(who: TestClient) -> dict[str, Any]:
    response = who.get("/donor/animals")
    assert response.status_code == 200, response.text
    return response.json()  # type: ignore[no-any-return]


def donor_link(engine: Engine, reference: object) -> str | None:
    """The email of the donor account of a donation, or None."""
    query = (
        select(Donor.email)
        .join(DonationSimulation, DonationSimulation.donor_id == Donor.id)
        .where(DonationSimulation.id == uuid.UUID(str(reference)))
    )
    with Session(engine) as session:
        return session.scalar(query)


def table_counts(engine: Engine) -> dict[str, int]:
    """The number of rows of each table, to prove that a refused request changed nothing."""
    with Session(engine) as session:
        tables = Base.metadata.sorted_tables
        return {t.name: session.scalar(select(func.count()).select_from(t)) or 0 for t in tables}
