"""B-28 tester: the real Worker and the real DRAFT workflow run one held draft job.

argv: the kind of the held job, and the mode of the model stub: warm (a valid reply), invented (a
reply with a fact that the shelter did not give), failed or timeout. "reply:" with a text gives that
reply (B-180). The stub is in place of the paid model, so no test calls the real model.
"""

import sys
import time
from dataclasses import replace

from app.db.settings import database_url
from sqlalchemy import create_engine
from workflows.drafts.model import ModelError, ModelReply, ModelRequest
from workflows.drafts.tool import model_tool
from workflows.drafts.workflow import DRAFT
from workflows.tools import TOOLS
from workflows.worker import Worker

kind, mode = sys.argv[1], sys.argv[2]


class Stub:
    name = "b28t-stub"

    def complete(self, request: ModelRequest) -> ModelReply:
        if mode == "warm":
            return ModelReply('{"template": "warm"}', 42)
        if mode == "invented":
            return ModelReply('{"template": "warm", "story": "Luna is from Penang."}', 42)
        if mode.startswith("reply:"):
            return ModelReply(mode.removeprefix("reply:"), 42)
        raise ModelError(mode)


tools = {**TOOLS, "draft_model": model_tool(Stub)}
worker = Worker(create_engine(database_url()), {kind: replace(DRAFT, kind=kind)}, tools=tools)
end = time.monotonic() + 20
while not worker.run_once():
    if time.monotonic() > end:
        sys.exit("No held draft job")
    time.sleep(0.5)
