"""The optional live check of B-89: one real draft from Gemini for the demo facts of Milo.

It makes one paid request. Thus pytest does not find it alone: run it by its path,
    PYTHONPATH=../api uv run pytest tests/gemini_live.py -s
It skips without GEMINI_API_KEY (and without DATABASE_URL). It never prints the key.
"""

import os
import uuid

import pytest
from sqlalchemy import Engine

from tests.b28t import row_text
from tests.drafts import run_draft
from workflows.drafts import gemini
from workflows.tools import TOOLS

pytestmark = pytest.mark.skipif(
    not os.environ.get("GEMINI_API_KEY", "").strip(), reason="Set GEMINI_API_KEY to run it."
)


@pytest.mark.parametrize("locale", ["en", "ms"])
def test_gemini_gives_a_draft_for_the_demo_campaign(
    engine: Engine, shelter: uuid.UUID, monkeypatch: pytest.MonkeyPatch, locale: str
) -> None:
    monkeypatch.delenv("DRAFT_MODEL", raising=False)
    job = run_draft(engine, shelter, dict(TOOLS), locale=locale)

    # First, so that no output of this test can show the key.
    if os.environ["GEMINI_API_KEY"].strip() in row_text(job):
        pytest.fail("The job has the key.", pytrace=False)
    draft = job.data["draft"]
    print({key: draft[key] for key in ("source", "fallback", "template", "model", "tokens")})
    assert (draft["source"], draft["fallback"]) == ("model", None)
    assert draft["model"] == gemini.DEFAULT_MODEL
    assert draft["tokens"] > 0
