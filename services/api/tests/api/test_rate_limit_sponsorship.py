"""SR-02: too many sponsorships from one client get 429, and no sponsorship is recorded."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.limits import WEB_SERVER, end_the_windows, from_web, refused, set_limit
from tests.api.sponsorships import records, sponsor, sponsor_as


def test_a_sponsorship_above_the_limit_gets_429_and_records_nothing(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 2)
    before = records(engine)
    assert [sponsor(client).status_code for _ in range(2)] == [201, 201]

    assert refused(sponsor(client))
    assert records(engine) == before + 2


def test_the_limit_counts_each_client_of_the_web_server(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    first, second = from_web("203.0.113.7"), from_web("198.51.100.9")
    before = records(engine)

    # The statuses first, so that a failed assertion does not show the shared value.
    result = [sponsor_as(client, headers) for headers in (first, first, second)]
    assert result == [201, 429, 201]
    assert records(engine) == before + 2


def test_the_count_starts_again_after_the_window(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    assert sponsor(client).status_code == 201
    assert refused(sponsor(client))

    end_the_windows(engine)
    assert sponsor(client).status_code == 201
