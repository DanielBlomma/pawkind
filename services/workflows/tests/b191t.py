"""Helpers for the tests of the tester for B-191: the texts, and a stub that replies to each first
word that the worker asks about. The stub always confirms the meaning, so only the reply for the
first words can refuse a translation.
"""

import json
import re
import uuid
from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import Engine

from tests.drafts import Stub
from tests.shelter_texts import about_of, run, save_about
from tests.translations import stub_tools
from workflows.drafts.model import ModelReply, ModelRequest

DIRECTIONS = [("en", "ms"), ("ms", "en")]
# (the English sentence, the Malay sentence). The first words are not in the tests of the coder.
PAIRS = [
    ("Kittens sleep in the sun.", "Anak kucing tidur di bawah matahari."),
    ("Teachers bring the dogs to school.", "Guru membawa anjing ke sekolah."),
    ("Cages are cleaned by us.", "Sangkar dibersihkan oleh kami."),
    ("Farmers give hay to the dogs.", "Petani memberi jerami kepada anjing."),
    ("Tomorrow we will wash the cats.", "Esok kami akan memandikan kucing."),
    ("Sometimes the dogs bark at night.", "Kadang-kadang anjing menyalak pada waktu malam."),
    ("Several dogs are old.", "Beberapa anjing sudah tua."),
    ("Nurses work with the cats.", "Jururawat bekerja dengan kucing."),
    ("Towels are useful for the dogs.", "Tuala berguna untuk anjing."),
    ("Buses stop at the gate.", "Bas berhenti di pintu pagar."),
    ("Storms scare the dogs.", "Ribut menakutkan anjing."),
    ("Music calms the cats.", "Muzik menenangkan kucing."),
]


def first(sentence: str) -> str:
    return sentence.split()[0]


def name_in(source: str) -> str:
    found = re.search(r"[^\W\d_]+", source)
    return found[0] if found else ""


@dataclass
class Judge(Stub):
    """It translates to the parts. Then it calls a word ordinary only when "ordinary" has it, with
    its source word. It calls each other word a name, with the first word of the source claim as its
    source word. Thus only "is_name" can refuse such a word.
    """

    parts: dict[str, Any] = field(default_factory=dict)
    ordinary: dict[str, str] = field(default_factory=dict)

    def asked(self) -> list[str]:
        """The words that the worker sent to the meaning check."""
        checks = [json.loads(request.user) for request in self.requests[1:]]
        return [first["word"] for data in checks for first in data.get("first_words", [])]

    def complete(self, request: ModelRequest) -> ModelReply:
        self.requests.append(request)
        data = json.loads(request.user)
        if "translation" not in data:
            return ModelReply(json.dumps(self.parts, ensure_ascii=False), self.tokens)
        reply: dict[str, Any] = {"all_supported": True}
        if "first_words" in data:
            reply["first_words"] = [
                {
                    "position": asked["position"],
                    "word": asked["word"],
                    "source_word": self.ordinary.get(asked["word"], name_in(asked["source"])),
                    "is_name": asked["word"] not in self.ordinary,
                }
                for asked in data["first_words"]
            ]
        return ModelReply(json.dumps(reply, ensure_ascii=False), self.tokens)


def about_translation(
    engine: Engine, shelter: uuid.UUID, source: str, locale: str, stub: Judge
) -> str | None:
    """The translation of the about text that a donor reads, or None for the original text."""
    job = save_about(engine, shelter, source, locale)
    found = run(engine, stub_tools(stub), job)
    about, about_locale, translation = about_of(engine, shelter)
    assert (about, about_locale) == (source, locale)
    assert found.data["translation"]["error"] == (None if translation else "rejected")
    assert translation is None or isinstance(translation, str)
    return translation
