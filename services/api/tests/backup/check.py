"""B-36: the Python steps of tests/ci/db-backup-restore.sh. Run it in services/api:

    uv run python -m tests.backup.check add URL           add records as the prototype adds them
    uv run python -m tests.backup.check compare URL URL   the same rows in each table of both
    uv run python -m tests.backup.check empty URL         no app object and no revision at base
    uv run python -m tests.backup.check demo URL          the demo fixtures are in the database

Each command prints what it checked. It ends with exit code 1 when a check fails.
"""

import sys
import uuid
from decimal import Decimal

from sqlalchemy import Connection, create_engine, text
from sqlalchemy.orm import Session

from app.db.models import Campaign, DonationSimulation, SponsorPreference, VisitEvent
from app.seed import demo_id, load_fixtures
from tests.db.test_b18_migrations_proof import OBJECTS

TABLES = text("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename")
DEMO_TABLES = ("shelters", "animals", "campaigns")


def add(url: str) -> None:
    """Three donations, one sponsorship and one visit event, with is_demo false."""
    engine = create_engine(url)
    with Session(engine) as session, session.begin():
        for slug, amount in (
            ("milo-vaccines", 25),
            ("bella-leg-surgery", 40),
            ("milo-vaccines", 7),
        ):
            campaign = session.get_one(Campaign, demo_id("campaign", slug))
            session.add(
                DonationSimulation(
                    shelter_id=campaign.shelter_id,
                    campaign_id=campaign.id,
                    amount=Decimal(amount),
                    idempotency_key=uuid.uuid4(),
                )
            )
        milo = demo_id("campaign", "milo-vaccines")
        session.add(SponsorPreference(amount=Decimal(500), campaign_ids=[milo]))
        session.add(
            VisitEvent(
                session_id=uuid.uuid4(),
                kind="donation",
                campaign="milo-vaccines",
                amount=Decimal(25),
                ua_class="browser",
            )
        )
    engine.dispose()
    print("added 3 donations, 1 sponsorship and 1 visit event")


def table_rows(connection: Connection) -> dict[str, tuple[int, str]]:
    """The row count and an md5 of all rows (in a fixed sequence) of each table."""
    result = {}
    for table in connection.scalars(TABLES):
        rows = "coalesce(string_agg(t::text, ',' ORDER BY t::text), '')"
        query = f'SELECT count(*), md5({rows}) FROM "{table}" t'
        count, digest = connection.execute(text(query)).one()
        result[table] = (count, digest)
    return result


def read(url: str) -> dict[str, tuple[int, str]]:
    engine = create_engine(url)
    with engine.connect() as connection:
        rows = table_rows(connection)
    engine.dispose()
    return rows


def compare(source: str, restored: str) -> bool:
    before, after = read(source), read(restored)
    for table in sorted(before.keys() | after.keys()):
        old, new = before.get(table), after.get(table)
        print(f"{'ok' if old == new else 'DIFFERENT'} {table}: source {old}, restored {new}")
    return bool(before) and before == after


def empty(url: str) -> bool:
    engine = create_engine(url)
    with engine.connect() as connection:
        revisions = connection.execute(text("SELECT count(*) FROM alembic_version")).scalar_one()
        objects = sorted(connection.scalars(OBJECTS))
    engine.dispose()
    print(f"revisions in alembic_version: {revisions}, app objects left: {objects or 'none'}")
    return revisions == 0 and not objects


def demo(url: str) -> bool:
    fixtures = load_fixtures()
    engine = create_engine(url)
    with engine.connect() as connection:
        counts = {
            table: connection.scalar(text(f"SELECT count(*) FROM {table} WHERE is_demo"))
            for table in DEMO_TABLES
        }
    engine.dispose()
    expected = {table: len(fixtures[table]) for table in DEMO_TABLES}
    print(f"demo records: {counts}, fixtures: {expected}")
    return counts == expected


def main(args: list[str]) -> None:
    if args[0] == "add":
        add(args[1])
        return
    checks = {"compare": lambda: compare(args[1], args[2]), "empty": lambda: empty(args[1])}
    checks["demo"] = lambda: demo(args[1])
    if not checks[args[0]]():
        sys.exit(f"FAIL check {args[0]}")


if __name__ == "__main__":
    main(sys.argv[1:])
