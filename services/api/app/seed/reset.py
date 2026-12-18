"""Delete the records that the prototype added: uv run python -m app.seed.reset

The prototype adds a record for each simulated donation and each simulated sponsorship. These
records have is_demo = false. The command deletes them and keeps the demo fixtures of the seed.
The raised amount of a campaign is the sum of its donations, thus it is the seed value again.
"""

import sys

from psycopg.errors import UndefinedTable
from sqlalchemy import create_engine, delete
from sqlalchemy.exc import ProgrammingError

from app.db.models import DonationSimulation, SponsorPreference
from app.db.settings import database_url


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
    except ProgrammingError as error:
        if not isinstance(error.orig, UndefinedTable):
            raise
        sys.exit("The database schema is missing. Run alembic upgrade head.")
    finally:
        engine.dispose()
    print(f"Deleted {donations} simulated donations and {sponsorships} simulated sponsorships.")


if __name__ == "__main__":
    main()
