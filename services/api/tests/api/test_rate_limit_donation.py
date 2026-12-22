"""B-33 criterion 1: too many donations from one client get 429, and no donation is recorded."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.donations import donate, new_records
from tests.api.limits import (
    WEB_SERVER,
    donate_as,
    end_the_windows,
    from_web,
    refused,
    set_limit,
)


def test_a_donation_above_the_limit_gets_429_and_records_nothing(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 2)
    assert [donate(client).status_code for _ in range(2)] == [201, 201]

    assert refused(donate(client))
    assert new_records(engine) == 2


def test_the_limit_counts_each_client_of_the_web_server(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    first, second = from_web("203.0.113.7"), from_web("198.51.100.9")

    # The statuses first, so that a failed assertion does not show the shared value.
    result = [donate_as(client, headers) for headers in (first, first, second)]
    assert result == [201, 429, 201]
    assert new_records(engine) == 2


def test_the_count_starts_again_after_the_window(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    assert donate(client).status_code == 201
    assert refused(donate(client))

    end_the_windows(engine)
    assert donate(client).status_code == 201
    assert new_records(engine) == 2
