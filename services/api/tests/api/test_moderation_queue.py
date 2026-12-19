"""B-26 criteria 1 and 3: the review queue gives the evidence of each item, also the reports."""

from datetime import datetime

from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.db.models import Evidence
from app.seed import demo_id
from tests.api.moderation import moderator_of, report
from tests.api.signup import EMAIL, NAME, new_shelter
from tests.api.test_contract import assert_agrees_with_the_schema


def test_the_queue_has_the_new_shelters_and_the_campaigns_in_review(
    client: TestClient, engine: Engine
) -> None:
    _, slug = new_shelter(client)
    gebu = demo_id("campaign", "gebu-dental-care")
    with Session(engine) as session, session.begin():
        shelter = demo_id("shelter", "paws-haven-kl")
        uri = "/demo/vet-estimate.pdf"
        session.add(
            Evidence(shelter_id=shelter, campaign_id=gebu, uri=uri, content_type="application/pdf")
        )
    response = moderator_of(client, engine).get("/moderation/queue")

    assert response.status_code == 200
    assert_agrees_with_the_schema("/moderation/queue", response)
    queue = response.json()
    [shelter_item] = queue["shelters"]
    assert {k: shelter_item[k] for k in ("id", "name", "email")} == {
        "id": slug,
        "name": NAME,
        "email": EMAIL,
    }
    assert datetime.fromisoformat(shelter_item["signed_up_at"]).tzinfo is not None
    [campaign] = queue["campaigns"]
    assert (campaign["id"], campaign["status"], campaign["target"]) == (
        "gebu-dental-care",
        "in_review",
        600,
    )
    assert campaign["shelter"] == {"id": "paws-haven-kl", "name": "Paws Haven KL"}
    assert campaign["animal"] == {"name": "Gebu", "species": "rabbit"}
    assert set(campaign["purpose"]) == {"en", "ms"}
    assert [(e["uri"], e["content_type"]) for e in campaign["evidence"]] == [
        (uri, "application/pdf")
    ]
    assert campaign["reports"] == [] and queue["reported"] == []


def test_a_report_of_a_user_goes_to_the_queue(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    assert moderator.get("/moderation/queue").json()["reported"] == []

    assert (
        report(client, "milo-vaccines", reason="duplicate", note="  Same as another page. ") == 204
    )
    assert report(client, "milo-vaccines", reason="photo_not_own") == 204
    response = moderator.get("/moderation/queue")

    assert_agrees_with_the_schema("/moderation/queue", response)
    [item] = response.json()["reported"]
    assert (item["id"], item["status"]) == ("milo-vaccines", "published")
    reports = [(r["reason"], r["note"]) for r in item["reports"]]
    assert reports == [("duplicate", "Same as another page."), ("photo_not_own", None)]
    assert all(datetime.fromisoformat(r["created_at"]) for r in item["reports"])
