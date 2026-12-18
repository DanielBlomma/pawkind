"""The photo score never sorts, gates or hides a campaign (memory #2131)."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.db.models import ModelResult
from app.seed import demo_id


def test_a_high_photo_score_does_not_change_the_list(client: TestClient, engine: Engine) -> None:
    before = client.get("/campaigns").json()
    with Session(engine) as session, session.begin():
        for key, score in [("max", 99.0), ("milo", 1.0)]:
            session.add(
                ModelResult(
                    shelter_id=demo_id("shelter", "paws-haven-kl"),
                    media_asset_id=demo_id("media", key),
                    model_name="pawpularity",
                    model_version="test",
                    output={"score": score},
                )
            )

    assert client.get("/campaigns").json() == before
