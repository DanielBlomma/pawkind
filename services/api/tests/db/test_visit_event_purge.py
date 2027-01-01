"""B-72 T2: the purge deletes the visit events older than 30 days and keeps the newer events."""

import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import URL, Engine, select
from sqlalchemy.orm import Session

from app.db.models import VisitEvent
from app.events import purge

NOW = datetime(2027, 1, 31, 12, tzinfo=UTC)
AGES = {"31 days": 31, "30 days and 1 s": 30, "29 days": 29, "now": 0}


def add_events(engine: Engine, now: datetime) -> None:
    with Session(engine) as session, session.begin():
        for campaign, days in AGES.items():
            extra = timedelta(seconds=1) if campaign == "30 days and 1 s" else timedelta()
            session.add(
                VisitEvent(
                    session_id=uuid.uuid4(),
                    kind="click",
                    campaign=campaign,
                    ua_class="browser",
                    created_at=now - timedelta(days=days) - extra,
                )
            )


def kept(engine: Engine) -> list[str]:
    with Session(engine) as session:
        return sorted(session.scalars(select(VisitEvent.campaign)))


def test_the_purge_deletes_only_the_events_older_than_30_days(engine: Engine) -> None:
    add_events(engine, NOW)

    with Session(engine) as session, session.begin():
        deleted = purge.purge(session, NOW)

    assert deleted == 2
    assert kept(engine) == ["29 days", "now"]


def test_an_event_that_is_exactly_30_days_old_stays(engine: Engine) -> None:
    exact = VisitEvent(
        session_id=uuid.uuid4(),
        kind="click",
        campaign="30 days",
        ua_class="browser",
        created_at=NOW - timedelta(days=30),
    )
    with Session(engine) as session, session.begin():
        session.add(exact)

    with Session(engine) as session, session.begin():
        assert purge.purge(session, NOW) == 0

    assert kept(engine) == ["30 days"]


def test_the_purge_command_uses_the_current_time(
    migrated_db: URL,
    engine: Engine,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    add_events(engine, datetime.now(UTC))
    monkeypatch.setenv("DATABASE_URL", migrated_db.render_as_string(False))

    purge.main()

    assert capsys.readouterr().out == "Deleted 2 visit events older than 30 days.\n"
    assert kept(engine) == ["29 days", "now"]
