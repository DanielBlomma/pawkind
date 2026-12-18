"""Criterion 3 of B-20: draft campaigns and campaigns in review do not show to the public."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Campaign

NOT_PUBLISHED = {"tompok-skin-treatment": "draft", "gebu-dental-care": "in_review"}


def test_the_seed_has_a_draft_and_a_campaign_in_review(client: TestClient, engine: Engine) -> None:
    with Session(engine) as session:
        statuses = {c.slug: c.status for c in session.scalars(select(Campaign))}
    assert {slug: statuses[slug] for slug in NOT_PUBLISHED} == NOT_PUBLISHED


def test_the_list_has_no_draft_and_no_campaign_in_review(client: TestClient) -> None:
    searches = [{}, {"q": "Tompok"}, {"q": "Gebu"}, {"q": "Gebu", "locale": "ms"}]
    for params in searches:
        listed = {item["id"] for item in client.get("/campaigns", params=params).json()}
        assert listed.isdisjoint(NOT_PUBLISHED), params


def test_the_detail_of_a_draft_or_a_campaign_in_review_gives_404(client: TestClient) -> None:
    for slug in NOT_PUBLISHED:
        response = client.get(f"/campaigns/{slug}")
        assert response.status_code == 404, slug
        assert response.json() == {"detail": "Campaign not found"}
