"""B-139 criterion 2: a reply with a new fact, an extra field, an unknown template or an error
gives the standard template text of each network."""

import json
import uuid

import pytest
from sqlalchemy import Engine

from tests.drafts import Stub, stub_tools
from tests.share_kit import run_share_kit, standard_en
from workflows.drafts.model import ModelError
from workflows.share_kit.validate import template_ids

VALID_IDS = {"facebook": "warm", "instagram": "short", "tiktok": "standard"}
REJECTED = [
    # A post in free text with a new fact.
    "Milo is vaccinated and 3 years old. Donate now!",
    # A new fact in place of a template id.
    json.dumps({**VALID_IDS, "tiktok": "Milo is blind"}),
    # Known templates, plus a new fact in an extra field.
    json.dumps({**VALID_IDS, "text": "Milo was hit by a car."}),
    json.dumps({**VALID_IDS, "care_need": "Milo needs surgery"}),
    # An unknown template id, and an id of another network.
    json.dumps({**VALID_IDS, "facebook": "funny"}),
    # A network is missing.
    json.dumps({"facebook": "warm", "instagram": "short"}),
    # The same key two times: json.loads keeps the last value, the validator refuses it.
    '{"facebook": "Milo is blind", "facebook": "warm", "instagram": "short", "tiktok": "short"}',
    json.dumps(list(VALID_IDS.values())),
    "",
    # JSON that is too deep for the parser.
    "[" * 10_000 + "]" * 10_000,
]
NEW_FACTS = ["vaccinated", "3 years", "blind", "car", "needs surgery", "funny"]


@pytest.mark.parametrize("text", REJECTED)
def test_the_validator_rejects_the_reply(text: str) -> None:
    assert template_ids(text) is None


def test_the_validator_accepts_a_known_id_for_each_network() -> None:
    assert template_ids(json.dumps(VALID_IDS)) == VALID_IDS


def assert_standard(texts: list[dict[str, str]], fallback: str) -> None:
    assert len(texts) == 6
    for text in texts:
        assert (text["template"], text["source"], text["fallback"]) == (
            "standard",
            "template",
            fallback,
        )
        assert not any(fact in text["text"] for fact in NEW_FACTS)
    for text in texts[:3]:
        assert text["text"] == standard_en(text["network"])


@pytest.mark.parametrize("text", REJECTED)
def test_a_rejected_reply_gives_the_standard_texts(
    engine: Engine, shelter: uuid.UUID, text: str
) -> None:
    job = run_share_kit(engine, shelter, stub_tools(Stub(text=text)))

    assert job.state == "succeeded"
    assert_standard(job.data["share_kit"]["texts"], "rejected")


FAILURES = [
    (ModelError("failed"), "failed"),
    (ModelError("timeout"), "timeout"),
    (RuntimeError("the provider broke"), "failed"),
]


@pytest.mark.parametrize(("error", "code"), FAILURES)
def test_a_model_error_gives_the_standard_texts(
    engine: Engine, shelter: uuid.UUID, error: Exception, code: str
) -> None:
    job = run_share_kit(engine, shelter, stub_tools(Stub(error=error)))

    assert (job.state, job.attempts) == ("succeeded", 1)
    assert_standard(job.data["share_kit"]["texts"], code)
    assert job.data["share_kit"]["tokens"] == 0


def test_no_model_gives_the_standard_texts(engine: Engine, shelter: uuid.UUID) -> None:
    job = run_share_kit(engine, shelter, stub_tools(None))

    assert_standard(job.data["share_kit"]["texts"], "unavailable")
    assert job.data["share_kit"]["model"] is None
