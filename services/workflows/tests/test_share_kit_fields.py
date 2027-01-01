"""B-242: each item of texts has the same fields, for a model text and for a standard template.
The Share kit section of README.md lists these fields: change the two together."""

import uuid

import pytest
from sqlalchemy import Engine

from tests.drafts import Stub, stub_tools
from tests.share_kit import VALID, run_share_kit
from workflows.drafts.model import ModelError

FIELDS = {"network", "locale", "text", "parts", "link", "template", "source", "fallback"}
REPLIES = {
    "model": (Stub(text=VALID), "model"),
    "rejected": (Stub(text="Milo is blind"), "template"),
    "failed": (Stub(error=ModelError("failed")), "template"),
    "no-model": (None, "template"),
}


@pytest.mark.parametrize("locale", ["en", "ms"])
@pytest.mark.parametrize(("stub", "source"), REPLIES.values(), ids=REPLIES.keys())
def test_each_item_has_the_same_fields(
    engine: Engine, shelter: uuid.UUID, stub: Stub | None, source: str, locale: str
) -> None:
    job = run_share_kit(engine, shelter, stub_tools(stub), locale=locale)

    texts = job.data["share_kit"]["texts"]
    assert [text["source"] for text in texts] == [source] * 6
    assert [set(text) for text in texts] == [FIELDS] * 6
