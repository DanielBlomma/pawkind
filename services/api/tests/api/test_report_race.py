"""B-26: a report and a rejection of the same campaign at the same time, in each order.

After the rejection, no report of the campaign stays open outside the queue.
"""

import threading
import time

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select, text
from sqlalchemy.orm import Session

from app.db.models import Moderator
from app.moderation.decisions import decide_campaign
from app.photos.storage import get_storage
from tests.api.login import account
from tests.api.moderation import REASON, moderator_of, report, state

WAITS = text(
    "SELECT count(*) FROM pg_stat_activity"
    " WHERE datname = current_database() AND wait_event_type = 'Lock'"
)


def test_a_report_before_the_rejection_is_closed(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    assert report(client, "milo-vaccines") == 204
    reject = moderator.post("/moderation/campaigns/milo-vaccines/reject", json={"reason": REASON})
    assert reject.status_code == 204
    assert (state(engine)["campaigns"]["milo-vaccines"], state(engine)["open"]) == ("rejected", 0)


def test_a_report_during_the_rejection_waits_and_gives_404(
    client: TestClient, engine: Engine
) -> None:
    email = account(engine, None)
    assert report(client, "milo-vaccines") == 204  # So that the campaign is in the queue.
    statuses: list[int] = []
    with Session(engine) as decision:
        moderator = decision.scalars(select(Moderator.id).where(Moderator.email == email)).one()
        decide_campaign(decision, get_storage(), moderator, "milo-vaccines", "reject", REASON)
        decision.flush()  # The rejection holds the row lock, and it is not committed yet.
        thread = threading.Thread(target=lambda: statuses.append(report(client, "milo-vaccines")))
        thread.start()
        deadline = time.monotonic() + 10
        with engine.connect() as watch:
            while thread.is_alive() and not watch.execute(WAITS).scalar():
                watch.rollback()  # pg_stat_activity keeps one snapshot in a transaction.
                assert time.monotonic() < deadline
                time.sleep(0.05)
        decision.commit()
    thread.join(10)

    assert statuses == [404]
    assert (state(engine)["campaigns"]["milo-vaccines"], state(engine)["open"]) == ("rejected", 0)
