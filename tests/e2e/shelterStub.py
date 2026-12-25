"""The model stub for the shelter texts (B-148) of the e2e worker (stubWorker.py).

The texts and the replies are in specs/b148t/shelterTexts.json, which the specs read too. An entry has the source
parts in en and ms. The reply is the text in the other language, or "bad" when the entry has it. "fail": the model
raises. "refused": the meaning check refuses. "hold": the reply waits for the release file of the test. The stub
writes each complete request to REQUESTS, so that a test sees what the model gets.
"""

import json
import os
import time
from dataclasses import asdict
from pathlib import Path
from typing import Any

from workflows.drafts.model import ModelError, ModelReply, ModelRequest
from workflows.drafts.tool import model_tool

ENTRIES = [
    entry
    for case in json.loads(Path(__file__).with_name("specs").joinpath("b148t/shelterTexts.json").read_text()).values()
    for entry in case.values()
]
DIR = Path(f"/tmp/pawkind-e2e-{os.environ.get('E2E_PORT_BASE', '11000')}-b148t")
REQUESTS = DIR / "requests.jsonl"
RELEASE = DIR / "release"
HOLD_SECONDS = 60


def found(parts: dict[str, str]) -> tuple[dict[str, Any], str] | None:
    """The entry with exactly these source parts and its source language. None: not a text of the B-148 tests."""
    return next(((entry, locale) for entry in ENTRIES for locale in ("en", "ms") if entry[locale] == parts), None)


def hold() -> None:
    end = time.monotonic() + HOLD_SECONDS
    while not RELEASE.exists() and time.monotonic() < end:
        time.sleep(0.2)


class ShelterStub:
    name = "e2e-shelter-stub"

    def complete(self, request: ModelRequest) -> ModelReply:
        DIR.mkdir(exist_ok=True)
        with REQUESTS.open("a") as file:
            file.write(json.dumps(asdict(request)) + "\n")
        data = json.loads(request.user)
        match = found(data.get("source", data))
        assert match is not None
        entry, locale = match
        if request.system.startswith("You check"):
            return ModelReply(json.dumps({"all_supported": not entry.get("refused", False)}), 1)
        if entry.get("hold"):
            hold()
        if entry.get("fail"):
            raise ModelError("failed")
        reply = entry.get("bad", entry)["ms" if locale == "en" else "en"]
        return ModelReply(json.dumps(reply, ensure_ascii=False), 1)


STUBBED = model_tool(lambda: ShelterStub())
