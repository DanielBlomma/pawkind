"""Criterion 1: the validator rejects a draft with an invented fact, and the result is the
template draft with only the facts of the shelter."""

import json
import uuid

import pytest
from sqlalchemy import Engine

from tests.drafts import FACTS, Stub, run_draft, stub_tools, template_parts
from workflows.drafts.validate import template_id

INVENTED = [
    # A draft in free text with an invented fact.
    "Milo is vaccinated and 3 years old.",
    # A full draft with invented facts, in place of a template id.
    json.dumps({"title": "Help Milo", "story": "Milo is vaccinated.", "need": "RM 900"}),
    # A known template, plus an invented fact in an extra field.
    json.dumps({"template": "warm", "story": "Milo was hit by a car."}),
    # An invented fact as the template id.
    json.dumps({"template": "Milo is blind"}),
    # A negation change: the facts say "does not need surgery".
    json.dumps({"template": "warm", "care_need": "Milo needs surgery"}),
    # An exchange of the age and the target.
    json.dumps({"template": "short", "age": "1200 years", "target": 2}),
    json.dumps(["warm"]),
    "",
]


@pytest.mark.parametrize("text", INVENTED)
def test_the_validator_rejects_a_reply_with_an_invented_fact(text: str) -> None:
    assert template_id(text) is None


@pytest.mark.parametrize("choice", ["standard", "warm", "short"])
def test_the_validator_accepts_only_a_known_template_id(choice: str) -> None:
    assert template_id(json.dumps({"template": choice})) == choice


@pytest.mark.parametrize("text", INVENTED)
def test_a_draft_with_an_invented_fact_gives_the_template_draft(
    engine: Engine, shelter: uuid.UUID, text: str
) -> None:
    job = run_draft(engine, shelter, stub_tools(Stub(text=text)))

    draft = job.data["draft"]
    assert job.state == "succeeded"
    assert (draft["source"], draft["fallback"]) == ("template", "rejected")
    assert draft["parts"] == template_parts()
    for invented in ["vaccinated", "3 years", "car", "blind", "needs surgery", "1200 years"]:
        assert invented not in json.dumps(draft["parts"])


def test_the_model_keeps_a_negation_and_each_value_in_its_place(
    engine: Engine, shelter: uuid.UUID
) -> None:
    facts = {**FACTS, "care_need": "Milo does not need surgery, only food"}
    job = run_draft(engine, shelter, stub_tools(Stub(text='{"template": "short"}')), facts)

    parts = job.data["draft"]["parts"]
    assert job.data["draft"]["source"] == "model"
    assert parts == {
        "title": "Milo: Milo does not need surgery, only food",
        "story": "Milo is a cat. Age: 2 years.",
        "need": "Target: RM 1,200. For: Milo does not need surgery, only food",
    }
