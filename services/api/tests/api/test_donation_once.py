"""Criterion 1 of B-21: two requests with the same key make one record and the same receipt."""

import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.donations import queries
from app.main import app
from tests.api.donations import donate, new_records


def test_a_second_request_with_the_same_key_gives_the_same_receipt(
    client: TestClient, engine: Engine
) -> None:
    key = uuid.uuid4()
    first = donate(client, key=key)
    second = donate(client, key=key)

    assert first.status_code == second.status_code == 201
    assert second.json() == first.json()
    assert new_records(engine) == 1


def test_another_key_makes_another_record(client: TestClient, engine: Engine) -> None:
    first, second = donate(client), donate(client)

    assert first.json()["reference"] != second.json()["reference"]
    assert new_records(engine) == 2


def test_a_known_key_with_another_amount_or_campaign_gives_409(
    client: TestClient, engine: Engine
) -> None:
    key = uuid.uuid4()
    donate(client, key=key)

    changes: list[dict[str, object]] = [{"amount": 30}, {"campaign_id": "bella-leg-surgery"}]
    for fields in changes:
        response = donate(client, key=key, **fields)
        assert response.status_code == 409, fields
        assert response.json() == {"detail": "Idempotency-Key used for another donation"}
    assert new_records(engine) == 1


def test_ten_requests_at_the_same_time_with_one_key_make_one_record(
    client: TestClient, engine: Engine
) -> None:
    key = uuid.uuid4()
    start = threading.Barrier(10)

    def request(_: int) -> tuple[int, str]:
        with TestClient(app) as own_client:
            start.wait()
            response = donate(own_client, key=key)
            return response.status_code, response.text

    with ThreadPoolExecutor(10) as pool:
        answers = set(pool.map(request, range(10)))

    assert len(answers) == 1
    assert answers.pop()[0] == 201
    assert new_records(engine) == 1


def test_a_second_request_waits_for_the_first_and_reads_its_record(
    client: TestClient, engine: Engine
) -> None:
    key = uuid.uuid4()
    with Session(engine) as first, Session(engine) as second:
        campaign = queries.published_campaign(first, "milo-vaccines")
        other = queries.published_campaign(second, "milo-vaccines")
        assert campaign is not None and other is not None
        added, _ = queries.record(first, campaign, Decimal(25), key)
        # The first transaction is open, so the second one waits on the unique key.
        with ThreadPoolExecutor(1) as pool:
            waiting = pool.submit(queries.record, second, other, Decimal(25), key)
            time.sleep(0.5)
            assert not waiting.done()
            first.commit()
            existing, new = waiting.result(timeout=10)
            assert existing.id == added.id and not new
    assert new_records(engine) == 1
