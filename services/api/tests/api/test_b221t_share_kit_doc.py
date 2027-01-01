"""B-221 (tester): the Share kit section of docs/authz.md names the fields and the kinds of the API.

It compares only names with the models, never sentences, so the text can change freely.
"""

import re
from pathlib import Path
from typing import get_args

from app.shelter_campaigns.share_kit import ShareKitOut, ShareText, TextPart

DOC = Path(__file__).resolve().parents[4] / "docs" / "authz.md"
HEADING = "\n## The Share kit of a campaign (B-139)\n"


def section() -> str:
    return DOC.read_text().split(HEADING, 1)[1].split("\n## ", 1)[0]


def test_the_answer_has_each_field_of_the_model() -> None:
    [answer] = re.findall(r'`(\{"state"[^`]*\})`', section())
    assert re.findall(r'"(\w+)"', answer) == list(ShareKitOut.model_fields)


def test_each_field_of_a_text_and_of_a_part_has_its_name() -> None:
    named = set(re.findall(r"`(\w+)`", section()))
    assert (ShareText.model_fields.keys() | TextPart.model_fields.keys()) - named == set()


def test_the_list_of_kinds_has_each_kind_and_no_other() -> None:
    listed = re.findall(r"^  - `(\w+)`:", section(), re.MULTILINE)
    assert sorted(listed) == sorted(get_args(TextPart.model_fields["kind"].annotation))
