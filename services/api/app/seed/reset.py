"""Delete the records that the prototype added: uv run python -m app.seed.reset

The prototype adds a record for each simulated donation and each simulated sponsorship. These
records have is_demo = false. The command deletes them and keeps the demo fixtures of the seed.
It also deletes each donor account (B-119) with its follows and sessions, so that no email of a
test person stays. The output does not change, because the usability kit reads it.
The raised amount of a campaign is the sum of its donations, thus it is the seed value again.
The published demo campaigns get the published times of the seed again, so the label "New"
(B-73) shows on the same demo campaigns after each reset.
"""

import sys
from datetime import UTC, datetime

from psycopg.errors import UndefinedTable
from sqlalchemy import Connection, create_engine, delete, update
from sqlalchemy.exc import ProgrammingError

from app.db.models import Campaign, DonationSimulation, Donor, SponsorPreference
from app.db.settings import database_url
from app.seed import demo_id, demo_published_at, load_fixtures


def restore_published_times(connection: Connection) -> None:
    """Give each published demo campaign of the fixtures its seed published time again.
    A campaign that the moderator rejected keeps its time.
    """
    now = datetime.now(UTC)
    for item in load_fixtures()["campaigns"]:
        published_at = demo_published_at(item, now)
        if published_at is not None:
            query = update(Campaign).where(
                Campaign.id == demo_id("campaign", item["slug"]),
                Campaign.status == "published",
                Campaign.is_demo.is_(True),
            )
            connection.execute(query.values(published_at=published_at))


def main() -> None:
    engine = create_engine(database_url())
    try:
        with engine.begin() as connection:
            donations = connection.execute(
                delete(DonationSimulation).where(DonationSimulation.is_demo.is_(False))
            ).rowcount
            sponsorships = connection.execute(
                delete(SponsorPreference).where(SponsorPreference.is_demo.is_(False))
            ).rowcount
            connection.execute(delete(Donor).where(Donor.is_demo.is_(False)))
            restore_published_times(connection)
    except ProgrammingError as error:
        if not isinstance(error.orig, UndefinedTable):
            raise
        sys.exit("The database schema is missing. Run alembic upgrade head.")
    finally:
        engine.dispose()
    print(f"Deleted {donations} simulated donations and {sponsorships} simulated sponsorships.")


if __name__ == "__main__":
    main()
