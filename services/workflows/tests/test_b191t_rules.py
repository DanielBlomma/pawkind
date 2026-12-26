"""B-191 criterion 4 (tester): each rule of the fact check refuses its case alone, with no help from
an other rule. The meaning check of the stub confirms each claim, so it cannot refuse the case.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.b191t import Judge, about_translation

CASES = {
    "a new number": ("Milo is a cat of 2 years.", "Milo ialah kucing berumur 3 tahun."),
    "a new place": ("Milo is at home with us.", "Milo berada di selangor dengan kami."),
    "a new name": ("Each day we feed the cats.", "Setiap hari Bella memberi makan kucing."),
    "an other medical fact": ("Milo needs medicine.", "Milo perlu antibiotik."),
    "a new negation": ("Milo plays with the cats.", "Milo tidak bermain dengan kucing."),
}


@pytest.mark.parametrize(("source", "reply"), CASES.values(), ids=CASES.keys())
def test_the_rule_refuses(engine: Engine, shelter: uuid.UUID, source: str, reply: str) -> None:
    stub = Judge(parts={"about": reply})

    assert about_translation(engine, shelter, source, "en", stub) is None
    assert len(stub.requests) == 1
