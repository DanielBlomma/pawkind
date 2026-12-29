"""Helpers for the tests of the tester for B-201: a model stub with an answer for each word, and
what a donor then reads.
"""

import json
import uuid
from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import Engine

from tests.drafts import Stub
from tests.shelter_texts import about_of, run, save_about
from tests.translations import stub_tools
from workflows.drafts.model import ModelReply, ModelRequest

# For each word of the translation: its source word, and True when the word is a name.
Answers = dict[str, tuple[str, bool]]


@dataclass
class Model(Stub):
    """It translates to the parts, and always confirms the general meaning. It gives the answers
    for the words that the worker asks about. It calls a word with no answer a name.
    """

    parts: dict[str, str] = field(default_factory=dict)
    answers: Answers = field(default_factory=dict)

    def entry(self, asked: dict[str, Any]) -> dict[str, Any]:
        source_word, is_name = self.answers.get(asked["word"], ("", True))
        return {
            "position": asked["position"],
            "word": asked["word"],
            "source_word": source_word,
            "is_name": is_name,
        }

    def complete(self, request: ModelRequest) -> ModelReply:
        self.requests.append(request)
        data = json.loads(request.user)
        if "translation" not in data:
            return ModelReply(json.dumps(self.parts, ensure_ascii=False), self.tokens)
        reply: dict[str, Any] = {"all_supported": True}
        if "first_words" in data:
            reply["first_words"] = [self.entry(asked) for asked in data["first_words"]]
        return ModelReply(json.dumps(reply, ensure_ascii=False), self.tokens)


def donor_reads(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, reply: str, answers: Answers
) -> tuple[str | None, int]:
    """The saved translation of the about text, or None for the original text, and the number of
    requests to the model.
    """
    job = save_about(engine, shelter, source, locale)
    model = Model(parts={"about": reply}, answers=answers)
    found = run(engine, stub_tools(model), job)
    about, about_locale, translation = about_of(engine, shelter)
    assert (about, about_locale) == (source, locale)
    assert found.data["translation"]["error"] == (None if translation else "rejected")
    return translation, len(model.requests)
