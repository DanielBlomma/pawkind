"""B-139 tester: the real Worker and the real SHARE_KIT workflow run one held Share kit job, with
a model stub in place of the paid model (the Gemini key is blocked, #3311).

argv: the kind of the held job and the mode of the stub:
- valid: 3 known template ids ("warm"), the control that the reply of the stub arrives.
- new-fact: the Facebook value is a post text with facts that the shelter did not give.
- extra-field: 3 known ids and one more field with a new fact.
- error: the model fails.
"""

import json
import sys
import time
from dataclasses import replace

from app.db.settings import database_url
from sqlalchemy import create_engine

from workflows.drafts.model import ModelError, ModelReply, ModelRequest
from workflows.drafts.tool import model_tool
from workflows.share_kit.workflow import SHARE_KIT
from workflows.tools import TOOLS
from workflows.worker import Worker

kind, mode = sys.argv[1], sys.argv[2]
WARM = {"facebook": "warm", "instagram": "warm", "tiktok": "warm"}
NEW_FACT = "Help Luna, 9 years old, who won a prize. Donate now!"
REPLIES = {
    "valid": WARM,
    "new-fact": {**WARM, "facebook": NEW_FACT},
    "extra-field": {**WARM, "age": "9 years old, won a prize"},
}


class Stub:
    name = "b139t-stub"

    def complete(self, request: ModelRequest) -> ModelReply:
        if mode == "error":
            raise ModelError("failed")
        return ModelReply(json.dumps(REPLIES[mode]), 42)


tools = {**TOOLS, "draft_model": model_tool(Stub)}
worker = Worker(create_engine(database_url()), {kind: replace(SHARE_KIT, kind=kind)}, tools=tools)
end = time.monotonic() + 20
while not worker.run_once():
    if time.monotonic() > end:
        sys.exit("No held Share kit job")
    time.sleep(0.5)
