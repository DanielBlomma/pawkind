"""B-33 criterion 1: too many shelter sign-ups from one client get 429, and no account is made."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.limits import refused, set_limit
from tests.api.moderation import state
from tests.api.signup import sign_up


def test_a_sign_up_above_the_limit_gets_429_and_makes_nothing(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "signup", 2)
    assert sign_up(client, "a@one.example", "Shelter One").status_code == 201
    assert sign_up(client, "a@one.example", "Shelter One").status_code == 409
    before = state(engine)

    response = sign_up(client, "b@two.example", "Shelter Two")
    assert refused(response)
    assert "set-cookie" not in response.headers
    assert state(engine) == before
