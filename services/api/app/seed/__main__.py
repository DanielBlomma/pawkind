"""Load the demo fixtures into the database of DATABASE_URL: uv run python -m app.seed"""

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db.settings import database_url
from app.seed import seed


def main() -> None:
    engine = create_engine(database_url())
    with Session(engine) as session, session.begin():
        seed(session)
    engine.dispose()
    print("The demo fixtures are in the database.")


if __name__ == "__main__":
    main()
