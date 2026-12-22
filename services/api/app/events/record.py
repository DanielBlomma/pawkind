"""Write an event after the answer, so that the event log never stops or slows a donation.

The writes use their own threads and their own small database pool, with short timeouts.
When all slots are busy, the event is dropped at once and nothing waits.
"""

import logging
from functools import cache

import anyio
import anyio.to_thread
from sqlalchemy import Engine, create_engine, select
from sqlalchemy.orm import Session

from app.db.models import Campaign, VisitEvent
from app.db.settings import database_url

SLOTS = 4
logger = logging.getLogger(__name__)
slots = anyio.Semaphore(SLOTS)
threads = anyio.CapacityLimiter(SLOTS)


@cache
def event_engine() -> Engine:
    """A pool only for the events: at most SLOTS connections, and a wait of 2 s at most."""
    return create_engine(
        database_url(),
        pool_size=SLOTS,
        max_overflow=0,
        pool_timeout=2,
        # A log of the SQL never shows a value of an event (criterion 5).
        hide_parameters=True,
        connect_args={"connect_timeout": 2, "options": "-c statement_timeout=2000"},
    )


def write(values: dict[str, object]) -> None:
    """Add the event. A click or a share keeps only the slug of a published campaign, so no other
    text reaches the log (criterion 5). A donation event has the slug that the donation checked.
    """
    with Session(event_engine()) as session, session.begin():
        if values["kind"] != "donation":
            published = select(Campaign.slug).where(
                Campaign.slug == values["campaign"], Campaign.status == "published"
            )
            if session.scalar(published) is None:
                return
        session.add(VisitEvent(**values))


async def record_event(values: dict[str, object]) -> None:
    """A background task. It logs only the class of an error, never the event or the request."""
    try:
        slots.acquire_nowait()
    except anyio.WouldBlock:
        logger.warning("A visit event was dropped, because all event slots are busy.")
        return
    try:
        await anyio.to_thread.run_sync(write, values, limiter=threads)
    except Exception as error:
        logger.warning("A visit event was not recorded: %s", type(error).__name__)
    finally:
        slots.release()
