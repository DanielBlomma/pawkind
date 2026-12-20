"""B-72 criterion 3 (API): the queue of the moderator has the flagged sessions with a reason."""

from datetime import datetime

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.bots import START, bot_session, donor_session
from tests.api.login import client_of
from tests.api.moderation import moderator_of
from tests.api.test_contract import assert_agrees_with_the_schema


def flagged(client: TestClient, engine: Engine) -> list[dict]:  # type: ignore[type-arg]
    response = moderator_of(client, engine).get("/moderation/queue")
    assert response.status_code == 200
    assert_agrees_with_the_schema("/moderation/queue", response)
    return response.json()["flagged_sessions"]  # type: ignore[no-any-return]


def test_a_scripted_bot_session_is_flagged_with_a_reason_and_a_donor_is_not(
    client: TestClient, engine: Engine
) -> None:
    bot = bot_session(engine)
    donor_session(engine)

    [item] = flagged(client, engine)

    assert set(item) == {"session", "first_at", "last_at", "events", "score", "reason"}
    assert item["session"] == bot.hex[:8]
    assert datetime.fromisoformat(item["first_at"]) == START
    assert (datetime.fromisoformat(item["last_at"]) - START).total_seconds() == 43.5
    assert item["events"] == 30
    assert 0.378 <= item["score"] <= 1
    assert item["reason"] == {
        "en": "Flagged because of: the user agent of an automation tool; "
        "a very regular rhythm (0).",
        "ms": "Ditanda kerana: ejen pengguna alat automasi; rentak yang sangat teratur (0).",
    }


def test_the_flagged_sessions_are_oldest_first(client: TestClient, engine: Engine) -> None:
    later = bot_session(engine, start=600)
    first = bot_session(engine)

    assert [item["session"] for item in flagged(client, engine)] == [first.hex[:8], later.hex[:8]]


def test_the_queue_has_no_ip_hash_and_no_user_agent_class(
    client: TestClient, engine: Engine
) -> None:
    bot_session(engine)

    text = moderator_of(client, engine).get("/moderation/queue").text

    assert "a" * 64 not in text
    assert "automation" not in text.replace("an automation tool", "")
    assert "ua_class" not in text and "ip_hash" not in text


def test_only_the_moderator_gets_the_flagged_sessions(client: TestClient, engine: Engine) -> None:
    bot_session(engine)
    member = client_of(client, engine, "paws-haven-kl")

    for other, status in ((client, 401), (member, 403)):
        response = other.get("/moderation/queue")
        assert response.status_code == status
        assert "flagged" not in response.text
