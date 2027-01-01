"""Delete the visit events after 30 days: uv run python -m app.events.purge

Staging runs it one time each day (the job purge in .github/workflows/deploy.yml), and each deploy
runs it after the migration (migrate-and-seed.sh). See docs/event-log.md.
"""

from datetime import UTC, datetime, timedelta

from sqlalchemy import create_engine, delete
from sqlalchemy.orm import Session

from app.db.models import VisitEvent
from app.db.settings import database_url

RETENTION = timedelta(days=30)


def purge(session: Session, now: datetime) -> int:
    """Delete each event older than RETENTION. Give the number of deleted events."""
    query = delete(VisitEvent).where(VisitEvent.created_at < now - RETENTION)
    return session.connection().execute(query).rowcount


def main() -> None:
    engine = create_engine(database_url())
    try:
        with Session(engine) as session, session.begin():
            deleted = purge(session, datetime.now(UTC))
    finally:
        engine.dispose()
    print(f"Deleted {deleted} visit events older than 30 days.")


if __name__ == "__main__":
    main()
