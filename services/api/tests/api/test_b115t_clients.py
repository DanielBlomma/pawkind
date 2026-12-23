"""B-115 K2 (tester): the "sponsorship" limit counts each client apart, and only the web server
can give the address of a client."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.limits import WEB_SERVER, from_web, set_limit
from tests.api.sponsorships import records, sponsor_as


def test_a_second_client_gets_201_while_the_first_is_at_its_limit(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 3)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    first, second = from_web("203.0.113.7"), from_web("198.51.100.9")
    before = records(engine)

    result = [sponsor_as(client, first) for _ in range(4)]
    result += [sponsor_as(client, second), sponsor_as(client, first)]
    assert result == [201, 201, 201, 429, 201, 429]
    assert records(engine) == before + 4


@pytest.mark.parametrize(
    "fake",
    [
        {"X-Client-Address": "198.51.100.10", "X-Web-Server-Proof": "not-the-proof"},
        {"X-Client-Address": "198.51.100.11"},
        {"X-Client-Address": "198.51.100.12", "X-Web-Server-Proof": ""},
    ],
    ids=["wrong proof", "no proof", "empty proof"],
)
def test_a_client_without_the_proof_cannot_choose_its_address(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch, fake: dict[str, str]
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    assert sponsor_as(client, {}) == 201
    before = records(engine)

    assert [sponsor_as(client, fake), sponsor_as(client, fake)] == [429, 429]
    assert records(engine) == before


def test_without_a_proof_on_the_api_the_address_header_is_ignored(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    monkeypatch.delenv("WEB_SERVER_PROOF", raising=False)
    assert sponsor_as(client, from_web("203.0.113.20", "")) == 201
    assert sponsor_as(client, from_web("203.0.113.21", "")) == 429


def test_the_addresses_of_one_ipv6_network_share_one_count(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    one, same_net, other_net = "2001:db8:1:1::1", "2001:db8:1:1::2", "2001:db8:1:2::1"
    result = [sponsor_as(client, from_web(address)) for address in (one, same_net, other_net)]
    assert result == [201, 429, 201]
