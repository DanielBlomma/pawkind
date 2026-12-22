"""B-72 criterion 5 (final test): an event keeps only the slug of a published campaign, no other
text."""

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.visits import all_text, rows, visit

EMAIL = "jane.doe@example.org"  # An invented address (RFC 2606 domain), not a real person.
NOT_PUBLISHED = [
    EMAIL,
    "no-such-campaign",  # A valid slug with no campaign.
    "tompok-skin-treatment",  # The seed draft.
    "gebu-dental-care",  # The seed campaign in review.
]


@pytest.mark.parametrize("campaign", NOT_PUBLISHED)
@pytest.mark.parametrize("kind", ["click", "share"])
def test_an_event_of_no_published_campaign_keeps_no_event(
    client: TestClient, events: Engine, kind: str, campaign: str
) -> None:
    body = {"kind": kind, "campaign_id": campaign}
    client.post("/events", json=body, headers=visit(uuid.uuid4()))

    assert rows(events) == []
    assert EMAIL not in all_text(events)


def test_a_click_on_a_published_campaign_still_keeps_one_event(
    client: TestClient, events: Engine
) -> None:
    body = {"kind": "click", "campaign_id": "milo-vaccines"}
    answer = client.post("/events", json=body, headers=visit(uuid.uuid4()))

    assert answer.status_code == 204
    assert [(e.kind, e.campaign) for e in rows(events)] == [("click", "milo-vaccines")]
