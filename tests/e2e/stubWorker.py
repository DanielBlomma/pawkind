"""The e2e worker (B-66 T4): the real worker and workflows, with a model stub for the translation.

The stub selects its reply from a marker word in the source title, so that a test controls it:
- Stubok: a good translation from the table below.
- Stubfact: the good translation, with a new place in the story (the fact check refuses it).
- Stubfail: the model raises (error "failed").
- Stubhold: the good translation, after the test writes the release file (HOLD_DIR/<title>).
Without a marker, the tool is the real model with no key ("unavailable"), as before. The second
call (the meaning check) gets {"all_supported": true}. Four threads, so that held jobs do not
stop the other jobs. The shelter texts (B-148) have their own stub in shelterStub.py.
"""

import json
import os
import threading
import time
from pathlib import Path

import shelterStub
from sqlalchemy import create_engine
from workflows.__main__ import WORKFLOWS
from workflows.drafts.model import ModelError, ModelReply, ModelRequest
from workflows.drafts.tool import model_tool
from workflows.tools import TOOLS
from workflows.worker import Worker

from app.db.settings import database_url

HOLD_DIR = Path(f"/tmp/pawkind-e2e-{os.environ.get('E2E_PORT_BASE', '11000')}-hold")
HOLD_SECONDS = 45
# The story and the need of the test (specs/b66t/stub.ts), in en and in ms.
TABLE = {
    "Kiki is a calm cat of 2 years. She needs eye surgery.": (
        "Kiki ialah kucing yang tenang berumur 2 tahun. Dia perlu pembedahan mata."
    ),
    "RM 300 pays for the surgery of Kiki.": "RM 300 membayar untuk pembedahan Kiki.",
}
TABLE |= {ms: en for en, ms in list(TABLE.items())}
MARKERS = ("Stubok", "Stubfact", "Stubfail", "Stubhold")


def translated(parts: dict[str, str], to_ms: bool) -> dict[str, str]:
    title = ("Bantu " if to_ms else "Help ") + parts["title"]
    return {"title": title, "story": TABLE[parts["story"]], "need": TABLE[parts["need"]]}


def hold(title: str) -> None:
    end = time.monotonic() + HOLD_SECONDS
    while not (HOLD_DIR / title).exists() and time.monotonic() < end:
        time.sleep(0.2)


class Stub:
    name = "e2e-stub"

    def complete(self, request: ModelRequest) -> ModelReply:
        if request.system.startswith("You check"):
            return ModelReply('{"all_supported": true}', 1)
        parts = json.loads(request.user)
        marker = next(m for m in MARKERS if m in parts["title"])
        if marker == "Stubfail":
            raise ModelError("failed")
        if marker == "Stubhold":
            hold(parts["title"])
        reply = translated(parts, "to Bahasa Melayu" in request.system)
        if marker == "Stubfact":
            place = " di Penang." if "to Bahasa Melayu" in request.system else " in Penang."
            reply["story"] = reply["story"].removesuffix(".") + place
        return ModelReply(json.dumps(reply, ensure_ascii=False), 1)


STUBBED = model_tool(lambda: Stub())


def translation(args: dict[str, object]) -> dict[str, object]:
    # The meaning check sends {"source": parts, "translation": parts}; a translation sends parts.
    data = json.loads(str(args["user"]))
    parts = data.get("source", data)
    # A shelter text (B-148) has no title. A text that shelterStub.py does not know goes to the real model with no key.
    if shelterStub.found(parts):
        return shelterStub.STUBBED(args)
    title = parts.get("title", "")
    if any(marker in title for marker in MARKERS):
        return STUBBED(args)
    return TOOLS["translation_model"](args)


if __name__ == "__main__":
    print("The worker runs. Push Ctrl+C to stop it.", flush=True)
    engine = create_engine(database_url(), hide_parameters=True)
    worker = Worker(engine, WORKFLOWS, tools={**TOOLS, "translation_model": translation})
    threads = [threading.Thread(target=worker.run_forever, daemon=True) for _ in range(4)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
