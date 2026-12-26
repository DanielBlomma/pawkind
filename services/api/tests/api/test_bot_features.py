"""B-72: the API and notebook 05 give the same feature values for the same sample sessions.

ml/tests/bot-sample-sessions.json has one session of each type of the generator of notebook 05
and the features of the notebook. ml/tests/test_bot_sample_sessions.py proves the notebook side.
This test writes the events to visit_events, as the API keeps them, and reads the features back.
"""

import json
import uuid
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.bot.predict import ua_class
from app.bot.sessions import features, session_events
from app.db.models import VisitEvent

ROOT = Path(__file__).resolve().parents[4]
SAMPLES = json.loads((ROOT / "ml" / "tests" / "bot-sample-sessions.json").read_text())


def write(engine: Engine, sample: dict) -> uuid.UUID:  # type: ignore[type-arg]
    session_id = uuid.uuid4()
    with Session(engine) as session, session.begin():
        for e in sample["events"]:
            session.add(
                VisitEvent(
                    session_id=session_id,
                    kind=e["kind"],
                    campaign=e["campaign"],
                    amount=e["amount"],
                    ua_class=ua_class(sample["user_agent"]),
                    created_at=datetime.fromtimestamp(e["time"], UTC),
                )
            )
    return session_id


def test_the_api_gives_the_features_of_notebook_05_for_the_sample_sessions(
    engine: Engine,
) -> None:
    samples = SAMPLES["sessions"]
    ids = [write(engine, sample) for sample in samples]

    with Session(engine) as session:
        groups = session_events(session)
        found = [features(groups[session_id]) for session_id in ids]

    assert len(samples) == 9
    assert found == [sample["features"] for sample in samples]
