"""B-62 criterion 7: no password and no session token of a sign-up in the logs or the answers."""

import logging

import pytest
from fastapi.testclient import TestClient

from tests.api.login import PASSWORD
from tests.api.signup import sign_up


def test_no_password_and_no_token_of_a_sign_up_in_the_logs_or_the_answers(
    client: TestClient, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.DEBUG)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.INFO)  # SQL with its parameters
    short = "short pw 11"

    answers = [sign_up(client, password=short), sign_up(client), client.get("/auth/me")]
    token = client.cookies["pawkind_session"]
    answers += [sign_up(client, password=PASSWORD + "2"), client.post("/auth/logout")]

    assert [a.status_code for a in answers] == [422, 201, 200, 409, 204]
    assert "login_sessions" in caplog.text  # The SQL log is on.
    for secret in (PASSWORD, short, token):
        assert secret not in caplog.text
        assert all(secret not in answer.text for answer in answers)
