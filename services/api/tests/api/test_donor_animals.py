"""B-119 criterion 3 (API): the one read of "My animals" gives the donations, the followed
animals and the newest progress update of each campaign, in en and ms.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.db.models import Campaign
from tests.api.donations import donate
from tests.api.donors import animals, donor_of
from tests.api.login import client_of
from tests.api.test_contract import assert_agrees_with_the_schema
from tests.api.updates import post_update

NOT_FOUND = (404, {"detail": "Campaign not found"})


def follow(who: TestClient, campaign: str) -> tuple[int, object]:
    response = who.put(f"/donor/follows/{campaign}")
    return response.status_code, response.json() if response.content else None


def test_the_read_gives_the_donations_the_follows_and_the_newest_updates(
    client: TestClient,
) -> None:
    donor = donor_of(client)
    first = donate(donor, campaign_id="bella-leg-surgery", amount=10).json()
    second = donate(donor, amount=20).json()
    for campaign in ("rimau-eye-treatment", "milo-vaccines", "putih-food", "putih-food"):
        assert follow(donor, campaign) == (204, None)

    response = donor.get("/donor/animals")
    assert_agrees_with_the_schema("/donor/animals", response)
    mine = response.json()

    assert [(d["reference"], d["campaign_id"], d["amount"]) for d in mine["donations"]] == [
        (second["reference"], "milo-vaccines", 20),
        (first["reference"], "bella-leg-surgery", 10),
    ]
    assert mine["donations"][1]["campaign_name"]["en"] == "Leg surgery for Bella"
    assert set(mine["donations"][1]["campaign_name"]) == {"en", "ms"}
    found = {c["id"]: (c["followed"], c["newest_update"]) for c in mine["campaigns"]}
    assert set(found) == {"milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment", "putih-food"}
    assert found["putih-food"] == (True, None)
    assert found["bella-leg-surgery"][0] is False
    newest = {slug: update["date"] for slug, (_, update) in found.items() if update}
    assert newest == {
        "milo-vaccines": "2026-12-12",
        "bella-leg-surgery": "2026-12-10",
        "rimau-eye-treatment": "2026-12-13",
    }
    rimau = found["rimau-eye-treatment"][1]
    assert rimau["text"]["en"] != rimau["text"]["ms"] and rimau["locale"] is None


def test_a_new_update_of_the_shelter_is_the_newest_in_en_and_ms(
    client: TestClient, engine: Engine
) -> None:
    donor = donor_of(client)
    assert follow(donor, "bella-leg-surgery") == (204, None)
    member = client_of(client, engine, "selangor-stray-care")
    text = "Bella berjalan dengan empat kaki hari ini."
    response = post_update(
        member, "selangor-stray-care", "bella-leg-surgery", locale="ms", text=text
    )
    assert response.status_code == 201

    (bella,) = animals(donor)["campaigns"]
    assert bella["newest_update"]["text"] == {"en": text, "ms": text}
    assert bella["newest_update"]["locale"] == "ms"


def test_the_donor_follows_only_a_published_campaign_and_can_stop(client: TestClient) -> None:
    donor = donor_of(client)
    for campaign in ("tompok-skin-treatment", "gebu-dental-care", "no-such-campaign"):
        assert follow(donor, campaign) == NOT_FOUND
    assert follow(donor, "coco-food") == (204, None)

    assert donor.delete("/donor/follows/coco-food").status_code == 204
    assert donor.delete("/donor/follows/coco-food").status_code == 204
    assert animals(donor) == {"donations": [], "campaigns": []}


def test_a_rejected_campaign_keeps_the_donation_but_leaves_the_animals(
    client: TestClient, engine: Engine
) -> None:
    donor = donor_of(client)
    reference = donate(donor, campaign_id="coco-food").json()["reference"]
    assert follow(donor, "coco-food") == (204, None)
    with Session(engine) as session, session.begin():
        session.execute(
            update(Campaign).where(Campaign.slug == "coco-food").values(status="rejected")
        )

    mine = animals(donor)
    assert [d["reference"] for d in mine["donations"]] == [reference]
    assert mine["campaigns"] == []
