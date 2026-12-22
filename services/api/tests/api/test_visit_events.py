"""B-72 T2: each new donation, click and share adds one anonymous visit event."""

import hashlib
import hmac
import uuid
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.visits import AGENT, IP, SALT, all_text, donate, event, rows, visit


def test_a_donation_a_click_and_a_share_keep_only_the_anonymous_fields(
    client: TestClient, events: Engine
) -> None:
    session = uuid.uuid4()
    answers = [donate(client, visit(session)), event(client, visit(session))]
    answers.append(event(client, visit(session), "share"))

    assert [a.status_code for a in answers] == [201, 204, 204]
    found = rows(events)
    assert [(e.kind, e.campaign, e.amount) for e in found] == [
        ("donation", "milo-vaccines", Decimal(25)),
        ("click", "milo-vaccines", None),
        ("share", "milo-vaccines", None),
    ]
    expected = hmac.new(SALT.encode(), IP.encode(), hashlib.sha256).hexdigest()
    assert {(e.session_id, e.ua_class, e.ip_hash) for e in found} == {
        (session, "browser", expected)
    }


def test_no_column_of_any_table_keeps_the_clear_ip_address_or_the_full_user_agent(
    client: TestClient, events: Engine
) -> None:
    session = uuid.uuid4()
    donate(client, visit(session))
    event(client, visit(session))
    event(client, visit(session), "share")

    assert len(rows(events)) == 3
    stored = all_text(events)
    assert "milo-vaccines" in stored  # The search reads the events.
    assert IP not in stored
    assert AGENT not in stored
    assert "Pixel 8" not in stored and "Chrome/131.0" not in stored


def test_a_replay_of_a_donation_adds_no_second_event(client: TestClient, events: Engine) -> None:
    headers = visit(uuid.uuid4()) | {"Idempotency-Key": str(uuid.uuid4())}
    body = {"campaign_id": "milo-vaccines", "amount": 25}
    answers = [client.post("/donations", json=body, headers=headers) for _ in range(2)]

    assert [a.status_code for a in answers] == [201, 201]
    assert [e.kind for e in rows(events)] == ["donation"]


def test_a_donation_without_a_valid_session_id_adds_no_event(
    client: TestClient, events: Engine
) -> None:
    no_session = {"X-Visit-IP": IP, "User-Agent": AGENT}
    answers = [donate(client, no_session), donate(client, no_session | {"X-Visit-Session": "x"})]

    assert [a.status_code for a in answers] == [201, 201]
    assert rows(events) == []


def test_a_script_is_automation_and_no_salt_keeps_no_ip_hash(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("EVENT_IP_SALT")
    assert event(client, visit(uuid.uuid4(), "python-requests/2.32.3")).status_code == 204

    assert [(e.ua_class, e.ip_hash) for e in rows(events)] == [("automation", None)]


def test_an_event_needs_a_session_id_a_known_kind_and_a_short_campaign_id(
    client: TestClient, events: Engine
) -> None:
    headers = visit(uuid.uuid4())
    answers = [
        client.post("/events", json={"kind": "click", "campaign_id": "a"}, headers={}),
        event(client, headers, "donation"),
        client.post("/events", json={"kind": "click", "campaign_id": "a" * 101}, headers=headers),
    ]

    assert [a.status_code for a in answers] == [422, 422, 422]
    assert rows(events) == []
