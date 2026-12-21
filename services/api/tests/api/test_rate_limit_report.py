"""B-33 criterion 1: too many reports from one client get 429, and no report is added."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.limits import refused, set_limit
from tests.api.moderation import report, state


def test_a_report_above_the_limit_gets_429_and_adds_nothing(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "report", 2, seconds=3600)
    assert [report(client, "milo-vaccines") for _ in range(2)] == [204, 204]
    before = state(engine)

    response = client.post("/campaigns/milo-vaccines/reports", json={"reason": "other"})
    assert refused(response, longer_than=3500, at_most=3600)
    assert state(engine) == before
    assert before["open"] == 2
