"""B-89 tester: the real Worker, the real DRAFT workflow and the real Gemini client run one held
draft job, against a local stub of the Gemini API (tests/model_server.py) in place of Google.

argv: the kind of the held job, and the case: no-key, wrong-key, no-answer or redirect. It prints
"ready" when the stub runs, and it ends after the job.
"""

import json
import os
import sys
import time
import uuid
from dataclasses import replace

from app.db.settings import database_url
from sqlalchemy import create_engine

from tests.model_server import Answer, gemini_body, serve
from workflows.drafts import gemini
from workflows.drafts.workflow import DRAFT
from workflows.worker import Worker

kind, case = sys.argv[1], sys.argv[2]
WARM = gemini_body('{"template": "warm"}')
INVALID = {"error": {"code": 400, "message": "API key not valid.", "status": "INVALID_ARGUMENT"}}
ANSWERS = {
    "no-key": Answer(body=WARM),
    "wrong-key": Answer(status=400, body=json.dumps(INVALID).encode()),
    # Longer than the model timeout: the stub never answers in time.
    "no-answer": Answer(delay=25, body=WARM),
    "redirect": Answer(status=302, location="/v1beta/other", body=WARM),
}

os.environ.pop("GEMINI_API_KEY", None)
if case != "no-key":
    os.environ["GEMINI_API_KEY"] = f"b89t-{uuid.uuid4().hex}"
with serve(ANSWERS[case]) as base:
    gemini.BASE = base
    worker = Worker(create_engine(database_url()), {kind: replace(DRAFT, kind=kind)})
    print("ready", flush=True)
    end = time.monotonic() + 60
    while not worker.run_once():
        if time.monotonic() > end:
            sys.exit("No held draft job")
        time.sleep(1.0)  # The poll of run_forever.
