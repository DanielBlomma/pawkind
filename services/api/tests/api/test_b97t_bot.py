"""B-97 (tester): the queue has the scripts and not the donors. The checks use only the session ids,
so that the same tests run against each version of the bot model."""

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.bots import CAMPAIGNS, add, bot_session, donor_session
from tests.api.test_bot_queue import flagged


def ids(client: TestClient, engine: Engine) -> list[str]:
    return [item["session"] for item in flagged(client, engine)]


def test_the_queue_has_the_slow_script_and_not_the_normal_donor(
    client: TestClient, engine: Engine
) -> None:
    bot = bot_session(engine)
    donor_session(engine)

    assert ids(client, engine) == [bot.hex[:8]]


@pytest.mark.parametrize("n", [2, 3, 4])
@pytest.mark.parametrize("gap", [0.0, 0.05, 0.3, 0.9])
def test_the_queue_has_no_donor_who_clicks_one_campaign_some_times_quickly(
    client: TestClient, engine: Engine, gap: float, n: int
) -> None:
    bot = bot_session(engine)
    clicks = [{"time": i * gap, "kind": "click"} for i in range(n)]
    add(engine, uuid.uuid4(), clicks, "browser")
    donation = {"time": 45, "kind": "donation", "amount": 25}
    add(engine, uuid.uuid4(), [*clicks, donation], "browser")

    assert ids(client, engine) == [bot.hex[:8]]


@pytest.mark.parametrize("n", [12, 30])
@pytest.mark.parametrize("gap", [0.0, 0.05, 0.2, 0.5])
def test_the_queue_has_a_fast_script_on_four_campaigns(
    client: TestClient, engine: Engine, n: int, gap: float
) -> None:
    script = uuid.uuid4()
    events = [
        {"time": i * gap, "kind": "click", "campaign": CAMPAIGNS[i % len(CAMPAIGNS)]}
        for i in range(n)
    ]
    add(engine, script, events, "automation")

    assert ids(client, engine) == [script.hex[:8]]
