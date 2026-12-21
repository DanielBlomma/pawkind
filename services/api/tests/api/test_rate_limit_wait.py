"""B-33: a request that waits for the lock of its count sees the time after the wait."""

import time
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, text

from tests.api.limits import donate_as, set_limit


def test_a_request_that_waits_until_the_window_ends_is_accepted(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    assert donate_as(client, {}) == 201
    with engine.connect() as other, ThreadPoolExecutor(1) as pool:
        # Another request holds the count for 1.5 s. The window ends after 0.5 s.
        other.execute(text("SELECT 1 FROM rate_limit_counts FOR UPDATE"))
        end = "clock_timestamp() + interval '0.5 second'"
        other.execute(text(f"UPDATE rate_limit_counts SET expires_at = {end}"))
        waiting = pool.submit(donate_as, client, {})
        time.sleep(1.5)
        assert not waiting.done()
        other.commit()
        assert waiting.result(timeout=10) == 201
