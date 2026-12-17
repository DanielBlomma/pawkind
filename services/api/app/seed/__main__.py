"""Load the demo fixtures into the database of DATABASE_URL: uv run python -m app.seed"""

import sys

from psycopg.errors import UndefinedTable
from sqlalchemy import create_engine
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.db.settings import database_url
from app.seed import seed


def main() -> None:
    engine = create_engine(database_url())
    try:
        with Session(engine) as session, session.begin():
            seed(session)
    except ProgrammingError as error:
        if not isinstance(error.orig, UndefinedTable):
            raise
        sys.exit("The database schema is missing. Run alembic upgrade head.")
    finally:
        engine.dispose()
    print("The demo fixtures are in the database.")


if __name__ == "__main__":
    main()
