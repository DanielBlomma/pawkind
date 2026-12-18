"""B-19 criterion 5: no password and no session token in the logs or in the API answers."""

import logging

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.login import PASSWORD, account, log_in


def test_no_password_and_no_token_in_the_logs_or_the_answers(
    client: TestClient, engine: Engine, caplog: pytest.LogCaptureFixture
) -> None:
    email = account(engine, "selangor-stray-care")
    caplog.set_level(logging.DEBUG)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.INFO)  # SQL with its parameters

    answers = [
        log_in(client, email, PASSWORD + "x"),
        log_in(client, email, "y" * 2000),
        client.post("/auth/login", json={"email": 1, "password": PASSWORD}),
        client.post("/auth/login", json=[PASSWORD]),
        log_in(client, email),
        client.get("/auth/me"),
        client.get("/shelters/selangor-stray-care/campaigns/bella-leg-surgery/donations"),
    ]
    token = client.cookies["pawkind_session"]
    answers.append(client.post("/auth/logout"))

    assert [a.status_code for a in answers] == [401, 422, 422, 422, 200, 200, 200, 204]
    assert "login_sessions" in caplog.text  # The SQL log is on.
    for secret in (PASSWORD, "y" * 2000, token):
        assert secret not in caplog.text
        assert all(secret not in answer.text for answer in answers)
