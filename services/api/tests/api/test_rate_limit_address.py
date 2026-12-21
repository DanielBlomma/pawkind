"""B-33: the API accepts the client address only from the web server, never from a client."""

import pytest
from fastapi.testclient import TestClient

from tests.api.limits import WEB_SERVER, donate_as, from_web, set_limit


def two_donations(client: TestClient, first: dict[str, str], second: dict[str, str]) -> int:
    """With a limit of 1: the status of the second donation."""
    assert donate_as(client, first) == 201
    return donate_as(client, second)


@pytest.mark.parametrize(
    ("proof", "sent"),
    [("", WEB_SERVER), (WEB_SERVER, "a-guess"), (WEB_SERVER, ""), (WEB_SERVER, WEB_SERVER + "x")],
    ids=["no value in the API", "a guess", "no value sent", "a longer value"],
)
def test_a_client_cannot_give_its_address(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, proof: str, sent: str
) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", proof)
    first, second = from_web("203.0.113.1", sent), from_web("203.0.113.2", sent)
    assert two_donations(client, first, second) == 429


@pytest.mark.parametrize("address", ["", "not an address", "203.0.113.1, 203.0.113.2"])
def test_a_wrong_address_of_the_web_server_is_not_a_new_client(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, address: str
) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    assert two_donations(client, {}, from_web(address)) == 429


def test_an_ipv6_client_is_its_64_network(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    first, same, other = (
        from_web("2001:db8::1"),
        from_web("2001:db8::ffff"),
        from_web("2001:db9::1"),
    )
    assert two_donations(client, first, same) == 429
    assert donate_as(client, other) == 201


def forwarded(entries: str) -> dict[str, str]:
    return {"X-Forwarded-For": entries}


def test_on_cloud_run_the_last_forwarded_address_is_the_direct_client(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The Google front end adds the address of the client as the last entry."""
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("K_SERVICE", "pawkind-api")
    first, same = forwarded("198.51.100.1, 203.0.113.9"), forwarded("198.51.100.2,203.0.113.9")
    assert two_donations(client, first, same) == 429
    assert donate_as(client, forwarded("198.51.100.1, 203.0.113.10")) == 201


def test_without_cloud_run_a_forwarded_address_is_not_a_new_client(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.delenv("K_SERVICE", raising=False)
    first, second = forwarded("203.0.113.1"), forwarded("203.0.113.2")
    assert two_donations(client, first, second) == 429


def test_an_ipv4_mapped_address_is_its_ipv4_address(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    assert two_donations(client, from_web("::ffff:203.0.113.1"), from_web("203.0.113.1")) == 429
    assert donate_as(client, from_web("::ffff:203.0.113.2")) == 201
