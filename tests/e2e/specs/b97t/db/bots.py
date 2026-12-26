"""Write bot_session (the slower script) and donor_session of services/api/tests/api/bots.py.

Output: {"bot": session id, "donor": session id} as JSON. The first event is one hour ago, so that
the purge of old events never deletes the sessions. The time between the events does not change.
"""

import json
import os
from datetime import UTC, datetime, timedelta

from sqlalchemy import create_engine

from tests.api import bots

bots.START = datetime.now(UTC) - timedelta(hours=1)
engine = create_engine(os.environ["DATABASE_URL"], hide_parameters=True)
print(json.dumps({"bot": str(bots.bot_session(engine)), "donor": str(bots.donor_session(engine))}))
