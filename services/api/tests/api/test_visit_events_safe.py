"""B-72 T2: the event log never stops or slows a donation, and logs no IP or user agent."""

import logging
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.events import record
from tests.api.donations import new_records
from tests.api.visits import AGENT, IP, donate, event, rows, visit


def fail(values: dict[str, object]) -> None:
    raise RuntimeError("the event table is not available")


def test_a_failed_event_does_not_stop_the_donation(
    client: TestClient,
    events: Engine,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    monkeypatch.setattr(record, "write", fail)

    answer = donate(client, visit(uuid.uuid4()))

    assert answer.status_code == 201
    assert new_records(events) == 1
    assert rows(events) == []
    assert "A visit event was not recorded: RuntimeError" in caplog.text


def test_no_log_line_has_the_clear_ip_address_or_the_full_user_agent(
    client: TestClient,
    events: Engine,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    caplog.set_level(logging.DEBUG)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.INFO)  # SQL with its parameters
    session = uuid.uuid4()
    answers = [donate(client, visit(session)), event(client, visit(session), "share")]
    answers.append(client.post("/events", json={"kind": "x"}, headers=visit(session)))
    monkeypatch.setattr(record, "write", fail)
    answers.append(event(client, visit(session)))

    assert [a.status_code for a in answers] == [201, 204, 422, 204]
    assert "INSERT INTO visit_events" in caplog.text  # The SQL log is on.
    assert "not recorded" in caplog.text
    assert IP not in caplog.text and AGENT not in caplog.text


def test_blocked_event_writes_do_not_slow_other_donations(
    client: TestClient,
    events: Engine,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    release, started = threading.Event(), threading.Semaphore(0)

    def blocked(values: dict[str, object]) -> None:
        started.release()
        release.wait(30)

    monkeypatch.setattr(record, "write", blocked)
    with ThreadPoolExecutor(record.SLOTS) as pool:
        waiting = [pool.submit(donate, client, visit(uuid.uuid4())) for _ in range(record.SLOTS)]
        for _ in range(record.SLOTS):
            assert started.acquire(timeout=10)
        begin = time.monotonic()
        answers = [donate(client, visit(uuid.uuid4())) for _ in range(3)]
        seconds = time.monotonic() - begin
        release.set()
        assert [w.result(timeout=10).status_code for w in waiting] == [201] * record.SLOTS

    assert [a.status_code for a in answers] == [201] * 3
    assert seconds < 3
    assert new_records(events) == record.SLOTS + 3
    assert caplog.text.count("dropped, because all event slots are busy") == 3
