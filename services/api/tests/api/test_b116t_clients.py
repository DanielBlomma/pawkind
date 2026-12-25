"""B-116 K2 (tester): the "event" limit counts each client apart, and only the web server can
give the address of a client."""

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.limits import WEB_SERVER, from_web, set_limit
from tests.api.visits import event, rows, visit


def sessions(engine: Engine) -> list[uuid.UUID]:
    """The tab id of each stored event, oldest first."""
    return [row.session_id for row in rows(engine)]


def test_a_second_client_gets_its_events_stored_while_the_first_is_at_its_limit(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 3)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    one, two = uuid.uuid4(), uuid.uuid4()
    first, second = visit(one) | from_web("203.0.113.7"), visit(two) | from_web("198.51.100.9")

    result = [event(client, first).status_code for _ in range(4)]
    result += [event(client, second).status_code, event(client, second, "share").status_code]
    result += [event(client, first).status_code]
    assert result == [204, 204, 204, 429, 204, 204, 429]
    assert sessions(events) == [one, one, one, two, two]
    assert [row.kind for row in rows(events)][-2:] == ["click", "share"]


@pytest.mark.parametrize(
    "fake",
    [
        {"X-Web-Server-Proof": "not-the-proof"},
        {},
        {"X-Web-Server-Proof": ""},
    ],
    ids=["wrong proof", "no proof", "empty proof"],
)
def test_a_client_without_the_proof_cannot_choose_its_address(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch, fake: dict[str, str]
) -> None:
    set_limit(monkeypatch, "event", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    assert event(client, visit(uuid.uuid4())).status_code == 204

    for address in ("198.51.100.10", "198.51.100.11", "2001:db8:5::1"):
        headers = visit(uuid.uuid4()) | fake | {"X-Client-Address": address}
        assert event(client, headers).status_code == 429
    assert len(rows(events)) == 1


def test_without_a_proof_on_the_api_the_address_header_is_ignored(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 1)
    monkeypatch.delenv("WEB_SERVER_PROOF", raising=False)
    first = visit(uuid.uuid4()) | from_web("203.0.113.20", "")
    second = visit(uuid.uuid4()) | from_web("203.0.113.21", "")
    assert [event(client, first).status_code, event(client, second).status_code] == [204, 429]
    assert len(rows(events)) == 1
