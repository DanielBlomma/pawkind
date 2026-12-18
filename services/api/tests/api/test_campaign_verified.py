"""B-31: the list tells if the need of a campaign has a verification source (verified need)."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.db.models import Campaign


def verified(client: TestClient) -> dict[str, bool]:
    return {item["id"]: item["verified"] for item in client.get("/campaigns").json()}


def test_each_seed_campaign_with_a_verification_source_is_verified(client: TestClient) -> None:
    assert set(verified(client).values()) == {True}


def test_a_campaign_without_a_verification_source_is_not_verified(
    client: TestClient, engine: Engine
) -> None:
    with Session(engine) as session, session.begin():
        session.execute(
            update(Campaign).where(Campaign.slug == "coco-food").values(verification=None)
        )

    result = verified(client)

    assert result["coco-food"] is False
    assert [slug for slug, value in result.items() if not value] == ["coco-food"]
