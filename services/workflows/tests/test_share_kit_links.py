"""B-139 criterion 4: each text has the campaign link of its language with the source tag of its
network. Text in the facts stays data."""

import uuid

import pytest
from sqlalchemy import Engine

from tests.drafts import FACTS, Stub, stub_tools
from tests.share_kit import LINKS, VALID, run_share_kit
from workflows.share_kit.links import tagged


@pytest.mark.parametrize("reply", [VALID, "not json"])
def test_each_text_has_the_link_with_the_tag_of_its_network(
    engine: Engine, shelter: uuid.UUID, reply: str
) -> None:
    job = run_share_kit(engine, shelter, stub_tools(Stub(text=reply)))

    texts = job.data["share_kit"]["texts"]
    assert len(texts) == 6
    for text in texts:
        link = f"{LINKS[text['locale']]}?src={text['network']}"
        assert text["link"] == link
        assert text["text"].count("https://") == 1
        assert link in text["text"]


def test_the_tag_keeps_the_query_and_the_fragment() -> None:
    link = "https://pawkind.example/ms/campaigns/c-1?a=1&src=old&b=&src=x#top"
    assert tagged(link, "tiktok") == (
        "https://pawkind.example/ms/campaigns/c-1?a=1&b=&src=tiktok#top"
    )


def test_the_tag_keeps_each_other_query_value_as_it_is() -> None:
    link = "https://pawkind.example/en/campaigns/c-1?ref=%FF&s%72c=old&q=a+b#top"
    assert tagged(link, "facebook") == (
        "https://pawkind.example/en/campaigns/c-1?ref=%FF&q=a+b&src=facebook#top"
    )


def test_a_field_in_a_fact_stays_text(engine: Engine, shelter: uuid.UUID) -> None:
    facts = {**FACTS, "animal_name": "{link}", "care_need": "Food {target} {species}"}
    job = run_share_kit(engine, shelter, stub_tools(Stub(text=VALID)), facts=facts)

    for text in job.data["share_kit"]["texts"]:
        assert text["text"].count("https://") == 1
        assert "{link}" in text["text"]
        assert "Food {target} {species}" in text["text"]
