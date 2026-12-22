"""The sample sessions of bot-sample-sessions.json have the features of notebook 05 (B-72).

The API test services/api/tests/api/test_bot_features.py reads the same file. Thus the API and
the notebook give the same feature values for the same sessions.
"""

import json
from pathlib import Path

import pandas as pd

from bot_data import TYPES
from bot_model import feature_table

SAMPLES = json.loads((Path(__file__).parent / "bot-sample-sessions.json").read_text())["sessions"]


def test_the_samples_have_one_session_of_each_type_of_the_generator():
    assert sorted(s["type"] for s in SAMPLES) == sorted(TYPES)


def test_the_notebook_gives_the_features_of_the_file():
    sessions = pd.DataFrame(
        [{"session": i, "user_agent": s["user_agent"]} for i, s in enumerate(SAMPLES)]
    )
    events = pd.DataFrame([e | {"session": i} for i, s in enumerate(SAMPLES) for e in s["events"]])

    table = feature_table(sessions, events)

    assert table.to_dict("records") == [s["features"] for s in SAMPLES]
