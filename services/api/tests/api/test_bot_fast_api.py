"""B-97: a script at full speed that posts to POST /events is in the queue with a true reason."""

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.bot import model
from app.bot.predict import MAX_EVENTS_PER_MINUTE
from app.bot.reason import phrase
from tests.api.bots import donor_session
from tests.api.test_bot_queue import flagged
from tests.api.visits import rows, visit


def test_a_fast_script_is_flagged_with_a_reason_and_a_donor_is_not(
    client: TestClient, events: Engine
) -> None:
    public = [campaign["id"] for campaign in client.get("/campaigns").json()][:4]
    script = uuid.uuid4()
    for i in range(30):
        body = {"kind": "click", "campaign_id": public[i % 4]}
        answer = client.post("/events", json=body, headers=visit(script, "curl/8.11.0"))
        assert answer.status_code == 204

    stored = rows(events)
    assert [(e.session_id, e.campaign) for e in stored] == [
        (script, public[i % 4]) for i in range(30)
    ]
    # Usually less than 1 s. A slow computer can need more, and the flag must not depend on it.
    # Run pytest with -s to see the time.
    print("30 events in", stored[-1].created_at - stored[0].created_at)
    donor = donor_session(events)

    [item] = flagged(client, events)

    assert item["session"] == script.hex[:8] != donor.hex[:8]
    assert item["events"] == 30
    assert item["reason"] == {
        "en": "Flagged because of: a user agent signal; many events per minute (60 or more).",
        "ms": "Ditanda kerana: isyarat ejen pengguna; "
        "banyak peristiwa setiap minit (60 atau lebih).",
    }


@pytest.mark.parametrize(
    ("rate", "en", "ms"),
    [(MAX_EVENTS_PER_MINUTE, "60 or more", "60 atau lebih"), (59.5, "59.5", "59.5")],
    ids=["at the maximum", "below the maximum"],
)
def test_the_reason_shows_the_maximum_rate_as_a_limit(rate: float, en: str, ms: str) -> None:
    assert model.MODEL is not None
    shown = [phrase(model.MODEL, "events_per_minute", rate, locale) for locale in ("en", "ms")]
    assert shown == [f"many events per minute ({en})", f"banyak peristiwa setiap minit ({ms})"]
