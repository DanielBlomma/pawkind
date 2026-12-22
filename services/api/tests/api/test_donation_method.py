"""B-120 T1: the API keeps the simulated payment method of each donation."""

import uuid
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select, text
from sqlalchemy.exc import IntegrityError

from app.db.models import DonationSimulation
from tests.api.donations import donate, new_records
from tests.api.test_donation_raised import raised


def kept_method(engine: Engine, reference: str) -> str:
    query = select(DonationSimulation.method).where(DonationSimulation.id == uuid.UUID(reference))
    with engine.connect() as connection:
        method: str | None = connection.scalar(query)
    assert method is not None
    return method


@pytest.mark.parametrize("method", ["duitnow_qr", "card"])
def test_the_api_keeps_the_method(client: TestClient, engine: Engine, method: str) -> None:
    receipt = donate(client, method=method).json()

    assert receipt["method"] == method
    assert kept_method(engine, receipt["reference"]) == method


def test_a_request_without_a_method_is_a_card_donation(client: TestClient, engine: Engine) -> None:
    receipt = donate(client).json()

    assert receipt["method"] == "card"
    assert kept_method(engine, receipt["reference"]) == "card"


@pytest.mark.parametrize("method", ["paypal", "", "CARD", "DuitNow QR", None, 1, True, ["card"]])
def test_another_method_gives_422_and_no_record(
    client: TestClient, engine: Engine, method: Any
) -> None:
    response = donate(client, method=method)

    assert response.status_code == 422, response.text
    assert response.json()["detail"][0]["loc"] == ["body", "method"]
    assert new_records(engine) == 0


def test_the_raised_amount_changes_as_before_for_the_two_methods(client: TestClient) -> None:
    assert donate(client, amount=25.5, method="duitnow_qr").status_code == 201
    assert raised(client, "milo-vaccines") == (145.5, 145.5)

    assert donate(client, amount=10, method="card").status_code == 201
    assert raised(client, "milo-vaccines") == (155.5, 155.5)


@pytest.mark.parametrize("method", ["duitnow_qr", "card"])
@pytest.mark.parametrize("amount", [4.99, 10000.01])
def test_the_amount_limits_are_the_same_for_the_two_methods(
    client: TestClient, engine: Engine, method: str, amount: float
) -> None:
    assert donate(client, amount=amount, method=method).status_code == 422
    assert new_records(engine) == 0


@pytest.mark.parametrize("method", ["duitnow_qr", "card"])
def test_a_replay_with_the_same_key_gives_the_same_receipt(
    client: TestClient, engine: Engine, method: str
) -> None:
    key = uuid.uuid4()
    first = donate(client, key=key, method=method)
    second = donate(client, key=key, method=method)

    assert first.status_code == second.status_code == 201
    assert second.json() == first.json()
    assert new_records(engine) == 1


def test_a_known_key_with_another_method_gives_409(client: TestClient, engine: Engine) -> None:
    key = uuid.uuid4()
    donate(client, key=key, method="duitnow_qr")

    for fields in [{"method": "card"}, {}]:
        response = donate(client, key=key, **fields)
        assert response.status_code == 409, fields
        assert response.json() == {"detail": "Idempotency-Key used for another donation"}
    assert new_records(engine) == 1


def test_the_database_refuses_another_method(client: TestClient, engine: Engine) -> None:
    assert donate(client, method="duitnow_qr").status_code == 201
    with engine.begin() as connection, pytest.raises(IntegrityError):
        connection.execute(text("UPDATE donation_simulations SET method = 'paypal'"))
