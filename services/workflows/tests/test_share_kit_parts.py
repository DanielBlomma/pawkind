"""B-139 T3: each post has ordered parts. The care need and the link are their own parts, so the
web gives the care need the language of the shelter, also when its text is the same as the
target, and never marks a part of a template that has no care need."""

import uuid
from typing import Any

import pytest
from app.shelter_campaigns.schemas import ShareFacts
from sqlalchemy import Engine

from tests.drafts import Stub, stub_tools
from tests.share_kit import FACTS, run_share_kit
from workflows.share_kit.templates import NETWORKS, TEMPLATES, parts, render

LINK = "https://pawkind.example/ms/campaigns/c-1?src=tiktok"
# The care need has the same text as the target: RM 1,200.
SAME = ShareFacts.model_validate({**FACTS, "care_need": "RM 1,200", "target": 1200})
CASES = [
    (network, template, locale)
    for network in NETWORKS
    for template, texts in TEMPLATES[network].items()
    for locale in texts
]


@pytest.mark.parametrize(("network", "template", "locale"), CASES)
def test_the_parts_mark_only_the_care_need_and_the_link(
    network: Any, template: str, locale: Any
) -> None:
    ordered = parts(network, template, locale, SAME, LINK)
    source = TEMPLATES[network][template][locale]
    whole = render(network, template, locale, SAME, LINK)
    assert "".join(part["text"] for part in ordered) == whole
    cares = [part["text"] for part in ordered if part["kind"] == "care_need"]
    assert cares == ["RM 1,200"] * source.count("{care_need}")
    assert [part["text"] for part in ordered if part["kind"] == "link"] == [LINK]
    # The target is plain text in the template language, also with the same text.
    texts = "".join(part["text"] for part in ordered if part["kind"] == "text")
    assert texts.count("RM 1,200") == source.count("{target}")


def test_the_short_tiktok_template_has_no_care_need_part() -> None:
    for locale in ("en", "ms"):
        ordered = parts("tiktok", "short", locale, SAME, LINK)
        assert [part["kind"] for part in ordered] == ["text", "link", "text"]


def test_the_job_keeps_the_parts_of_each_post(engine: Engine, shelter: uuid.UUID) -> None:
    reply = '{"facebook": "standard", "instagram": "standard", "tiktok": "short"}'
    job = run_share_kit(engine, shelter, stub_tools(Stub(text=reply)))
    for text in job.data["share_kit"]["texts"]:
        assert "".join(part["text"] for part in text["parts"]) == text["text"]
        kinds = [part["kind"] for part in text["parts"]]
        assert kinds.count("care_need") == (0 if text["network"] == "tiktok" else 1)
        assert kinds.count("link") == 1
