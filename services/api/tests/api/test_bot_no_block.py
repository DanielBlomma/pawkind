"""B-72 criterion 4: a flag never blocks, deletes or changes a donation, a click or a share."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select, text
from sqlalchemy.orm import Session

from app.db.models import DonationSimulation, VisitEvent
from tests.api.bots import bot_session
from tests.api.donations import donate as donate_without_session
from tests.api.moderation import moderator_of
from tests.api.test_donation_raised import raised
from tests.api.visits import donate, event


def tables(engine: Engine) -> list[list[str]]:
    """Each row of the donations and of the visit events as text."""
    names = (DonationSimulation.__tablename__, VisitEvent.__tablename__)
    with engine.connect() as connection:
        query = 'SELECT t::text FROM "{}" t ORDER BY id'
        return [list(connection.execute(text(query.format(n))).scalars()) for n in names]


def test_a_flagged_session_still_donates_clicks_and_shares(
    client: TestClient, engine: Engine, events: Engine
) -> None:
    bot = bot_session(engine)
    moderator = moderator_of(client, engine)
    [item] = moderator.get("/moderation/queue").json()["flagged_sessions"]
    assert item["session"] == bot.hex[:8]
    headers = {"X-Visit-Session": str(bot), "User-Agent": "curl/8.11.0"}

    answers = [donate(client, headers).status_code, event(client, headers).status_code]
    answers.append(event(client, headers, "share").status_code)

    assert answers == [201, 204, 204]
    assert raised(client, "milo-vaccines") == (145, 145)
    with Session(engine) as session:
        kinds = session.scalars(select(VisitEvent.kind).where(VisitEvent.session_id == bot))
        assert sorted(set(kinds)) == ["click", "donation", "share"]


def test_a_read_of_the_queue_changes_no_donation_and_no_event(
    client: TestClient, engine: Engine
) -> None:
    bot_session(engine)
    assert donate_without_session(client).status_code == 201
    before = tables(engine)
    moderator = moderator_of(client, engine)

    assert len(moderator.get("/moderation/queue").json()["flagged_sessions"]) == 1

    assert tables(engine) == before
    assert raised(client, "milo-vaccines") == (145, 145)
