"""Criterion 4 of B-31: one confirmation makes one simulated sponsorship record."""

import threading
import uuid
from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Campaign, SponsorPreference
from app.main import app
from tests.api.sponsorships import TWO, records, sponsor


def test_one_request_keeps_the_amount_and_the_campaigns_in_sequence(
    client: TestClient, engine: Engine
) -> None:
    response = sponsor(client, campaign_ids=TWO[::-1], amount=250.5)

    assert response.status_code == 201, response.text
    with Session(engine) as session:
        (record,) = session.scalars(select(SponsorPreference)).all()
        slugs = [session.get_one(Campaign, campaign_id).slug for campaign_id in record.campaign_ids]
    assert str(record.id) == response.json()["reference"]
    assert (slugs, float(record.amount), record.is_demo) == (TWO[::-1], 250.5, False)


def test_a_second_request_with_the_same_key_gives_the_same_answer(
    client: TestClient, engine: Engine
) -> None:
    key = uuid.uuid4()
    first, second = sponsor(client, key=key), sponsor(client, key=key)

    assert first.status_code == second.status_code == 201
    assert second.json() == first.json()
    assert records(engine) == 1


def test_another_key_makes_another_record(client: TestClient, engine: Engine) -> None:
    first, second = sponsor(client), sponsor(client)

    assert first.json()["reference"] != second.json()["reference"]
    assert records(engine) == 2


def test_a_known_key_with_other_campaigns_or_amount_gives_409(
    client: TestClient, engine: Engine
) -> None:
    key = uuid.uuid4()
    sponsor(client, key=key)

    changes: list[dict[str, object]] = [
        {"amount": 501},
        {"campaign_ids": TWO[::-1]},
        {"campaign_ids": TWO[:1]},
    ]
    for fields in changes:
        response = sponsor(client, key=key, **fields)
        assert response.status_code == 409, fields
        assert response.json() == {"detail": "Idempotency-Key used for another sponsorship"}
    assert records(engine) == 1


def test_ten_requests_at_the_same_time_with_one_key_make_one_record(
    client: TestClient, engine: Engine
) -> None:
    key = uuid.uuid4()
    start = threading.Barrier(10)

    def request(_: int) -> tuple[int, str]:
        with TestClient(app) as own_client:
            start.wait()
            response = sponsor(own_client, key=key)
            return response.status_code, response.text

    with ThreadPoolExecutor(10) as pool:
        answers = set(pool.map(request, range(10)))

    assert len(answers) == 1
    assert answers.pop()[0] == 201
    assert records(engine) == 1
