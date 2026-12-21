"""B-33: the lock of a count: a request that waits sees the time after the wait, and a count that
another request deletes is made again."""

import time
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, delete, text
from sqlalchemy.orm import Session

from app import rate_limit
from app.db.models import RateLimitCount
from tests.api.limits import donate_as, end_the_windows, set_limit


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


def test_a_count_that_the_cleanup_deletes_before_the_lock_is_made_again(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "donation", 1)
    assert donate_as(client, {}) == 201
    end_the_windows(engine)
    original = rate_limit.insert_empty
    deleted: list[int] = []

    def insert_then_cleanup(session: Session, bucket: str) -> None:
        original(session, bucket)
        if not deleted:  # The cleanup of another request, between the insert and the lock.
            with engine.begin() as other:
                deleted.append(other.execute(delete(RateLimitCount)).rowcount)

    monkeypatch.setattr(rate_limit, "insert_empty", insert_then_cleanup)
    assert donate_as(client, {}) == 201
    assert deleted == [1]
    assert donate_as(client, {}) == 429
