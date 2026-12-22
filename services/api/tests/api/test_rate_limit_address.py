"""B-33: the API accepts the client address only from the web server, never from a client.

The shared value is random in each run. No assertion and no test argument holds it, so that a
failed test does not show it: each test keeps the statuses first and then compares them.
"""

import pytest
from fastapi.testclient import TestClient

from tests.api.limits import WEB_SERVER, donate_as, from_web, set_limit

# (the value of the API, the value that the request sends)
WRONG = {
    "no value in the API": ("", WEB_SERVER),
    "a guess": (WEB_SERVER, "a-guess"),
    "no value sent": (WEB_SERVER, ""),
    "a longer value": (WEB_SERVER, WEB_SERVER + "x"),
}


def statuses(client: TestClient, *requests: dict[str, str]) -> list[int]:
    """With a limit of 1: the status of each donation, in sequence."""
    return [donate_as(client, headers) for headers in requests]


@pytest.fixture
def limit_of_one(monkeypatch: pytest.MonkeyPatch) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)


@pytest.mark.parametrize("case", list(WRONG))
def test_a_client_cannot_give_its_address(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, case: str
) -> None:
    set_limit(monkeypatch, "donation", 1)
    proof, sent = WRONG[case]
    monkeypatch.setenv("WEB_SERVER_PROOF", proof)
    result = statuses(client, from_web("203.0.113.1", sent), from_web("203.0.113.2", sent))
    assert result == [201, 429]


@pytest.mark.parametrize("address", ["", "not an address", "203.0.113.1, 203.0.113.2"])
@pytest.mark.usefixtures("limit_of_one")
def test_a_wrong_address_of_the_web_server_is_not_a_new_client(
    client: TestClient, address: str
) -> None:
    result = statuses(client, {}, from_web(address))
    assert result == [201, 429]


@pytest.mark.usefixtures("limit_of_one")
def test_an_ipv6_client_is_its_64_network(client: TestClient) -> None:
    addresses = ["2001:db8::1", "2001:db8::ffff", "2001:db9::1"]
    result = statuses(client, *[from_web(address) for address in addresses])
    assert result == [201, 429, 201]


@pytest.mark.usefixtures("limit_of_one")
def test_an_ipv4_mapped_address_is_its_ipv4_address(client: TestClient) -> None:
    addresses = ["::ffff:203.0.113.1", "203.0.113.1", "::ffff:203.0.113.2"]
    result = statuses(client, *[from_web(address) for address in addresses])
    assert result == [201, 429, 201]


def forwarded(entries: str) -> dict[str, str]:
    return {"X-Forwarded-For": entries}


def test_on_cloud_run_the_last_forwarded_address_is_the_direct_client(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The Google front end adds the address of the client as the last entry."""
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("K_SERVICE", "pawkind-api")
    entries = [
        "198.51.100.1, 203.0.113.9",
        "198.51.100.2,203.0.113.9",
        "198.51.100.1, 203.0.113.10",
    ]
    assert statuses(client, *[forwarded(e) for e in entries]) == [201, 429, 201]


def test_without_cloud_run_a_forwarded_address_is_not_a_new_client(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.delenv("K_SERVICE", raising=False)
    assert statuses(client, forwarded("203.0.113.1"), forwarded("203.0.113.2")) == [201, 429]
