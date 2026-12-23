"""B-139: a valid model reply gives 6 post texts from the selected templates."""

import json
import uuid

from sqlalchemy import Engine

from tests.drafts import Stub, stub_tools
from tests.share_kit import LINKS, VALID, run_share_kit, standard_en
from workflows.__main__ import WORKFLOWS
from workflows.share_kit.workflow import SHARE_KIT


def test_a_valid_reply_gives_6_texts_from_the_model(engine: Engine, shelter: uuid.UUID) -> None:
    stub = Stub(text=VALID, tokens=31)
    job = run_share_kit(engine, shelter, stub_tools(stub))

    kit = job.data["share_kit"]
    assert (job.state, job.attempts, len(stub.requests)) == ("succeeded", 1, 1)
    pairs = [(text["locale"], text["network"]) for text in kit["texts"]]
    assert pairs == [
        (loc, net) for loc in ("en", "ms") for net in ("facebook", "instagram", "tiktok")
    ]
    chosen = {"facebook": "warm", "instagram": "short", "tiktok": "standard"}
    for text in kit["texts"]:
        assert text["template"] == chosen[text["network"]]
        assert (text["source"], text["fallback"]) == ("model", None)
    assert (kit["model"], kit["tokens"], kit["prompt_version"]) == (
        "stub-model",
        31,
        "share-kit-v1",
    )
    by_key = {(text["locale"], text["network"]): text["text"] for text in kit["texts"]}
    assert by_key[("en", "tiktok")] == standard_en("tiktok")
    assert by_key[("en", "instagram")] == (
        f"Milo: Surgery for a broken leg\nTarget: RM 1,200\n{LINKS['en']}?src=instagram\n#PawKind"
    )
    assert by_key[("ms", "facebook")] == (
        "Kenali Milo, seekor kucing.\n"
        "Dengan bantuan anda, kami boleh membayar untuk: Surgery for a broken leg\n"
        f"Setiap derma membantu ke arah RM 1,200.\n{LINKS['ms']}?src=facebook"
    )


def test_the_language_of_the_shelter_comes_first(engine: Engine, shelter: uuid.UUID) -> None:
    job = run_share_kit(engine, shelter, stub_tools(Stub(text=VALID)), locale="ms")

    locales = [text["locale"] for text in job.data["share_kit"]["texts"]]
    assert locales == ["ms"] * 3 + ["en"] * 3


def test_the_model_gets_only_the_facts_as_data(engine: Engine, shelter: uuid.UUID) -> None:
    stub = Stub(text=VALID)
    run_share_kit(engine, shelter, stub_tools(stub))

    sent = json.loads(stub.requests[0].user)
    assert sent == {
        "animal_name": "Milo",
        "species": "cat",
        "care_need": "Surgery for a broken leg",
        "target": "1200",
        "locale": "en",
    }


def test_the_worker_runs_share_kit_with_only_the_model_tool(
    engine: Engine, shelter: uuid.UUID
) -> None:
    assert WORKFLOWS["share_kit"] is SHARE_KIT
    assert SHARE_KIT.tools == frozenset({"draft_model"})
    job = run_share_kit(engine, shelter, stub_tools(Stub(text=VALID)))

    calls = [call for entry in job.history for call in entry["tools"]]
    assert calls == [{"tool": "draft_model", "outcome": "called"}]


def test_the_facts_of_a_demo_seed_campaign_give_6_texts(engine: Engine, shelter: uuid.UUID) -> None:
    """The API gives a seed campaign the animal, the en purpose and the target (no revision)."""
    care_need = "Pays for Milo's first two vaccines and a health check."
    facts = {"animal_name": "Milo", "species": "cat", "care_need": care_need, "target": 500.0}
    job = run_share_kit(engine, shelter, stub_tools(Stub(text=VALID)), facts=facts)

    texts = job.data["share_kit"]["texts"]
    assert (job.state, len(texts)) == ("succeeded", 6)
    assert all(care_need in text["text"] and "RM 500" in text["text"] for text in texts)
