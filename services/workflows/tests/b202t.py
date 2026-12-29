"""Helpers for the tests of the tester for B-202: short texts in en and ms, and a model stub that
reads the target language in the meaning check, as the real model must do.
"""

import json
import uuid
from dataclasses import replace

from sqlalchemy import Engine

from tests.b201t import Answers, Model
from tests.drafts import Stub
from tests.shelter_texts import about_of, add_person, card_of, run, save_about, save_card
from tests.translations import (
    GOOD_MS,
    SOURCE,
    add_campaign,
    only_original,
    run_translation,
    stub_tools,
    texts,
)
from workflows.drafts.model import ModelReply, ModelRequest
from workflows.translations.lists import LETTERS

COLUMNS = {"title": "name", "story": "story", "need": "purpose"}
PARTS = {"en": SOURCE, "ms": GOOD_MS}
OTHER = {"en": "ms", "ms": "en"}
ROLES = {"en": "Cat carer", "ms": "Penjaga kucing"}
NAMES = {"en": "English", "ms": "Bahasa Melayu"}
# Correct pairs, with the first word of each language when the meaning check must confirm it.
PAIRS = [
    {"en": "The animals sleep.", "ms": "Haiwan tidur."},
    {"en": "Volunteers love animals.", "ms": "Sukarelawan suka haiwan."},
    {"en": "Every animal deserves love.", "ms": "Setiap haiwan berhak disayangi."},
    {"en": "Volunteers clean cages daily.", "ms": "Sukarelawan membersihkan sangkar setiap hari."},
    {"en": "Milo sleeps.", "ms": "Milo tidur."},
    {"en": "Welcome!", "ms": "Selamat datang!"},
    {"en": "Dogs love walks.", "ms": "Anjing suka bersiar-siar."},
]
FIRST: Answers = {
    "Haiwan": ("animals", False),
    "Sukarelawan": ("Volunteers", False),
    "Volunteers": ("Sukarelawan", False),
    "Selamat": ("Welcome", False),
    "Welcome": ("Selamat", False),
    "Anjing": ("Dogs", False),
    "Dogs": ("Anjing", False),
}
MORE = {"en": "We have a cat. They adore the", "ms": "Kami ada seekor kucing. Mereka sangat sayang"}


def words(text: str) -> set[str]:
    return set(LETTERS.findall(text.lower()))


KNOWN = {
    locale: words(" ".join([*PARTS[locale].values(), *(p[locale] for p in PAIRS), MORE[locale]]))
    | words(ROLES[locale])
    for locale in ("en", "ms")
}


def true_condition(request: ModelRequest) -> str:
    """The text of the prompt that says when the model can reply all_supported true."""
    return request.system.split('{"all_supported": true} only when')[1].split("Else")[0]


class LanguageModel(Model):
    """It confirms a translation only when each word is in the language that the prompt asks for.
    When the prompt does not ask for a language, it confirms each text.
    """

    def complete(self, request: ModelRequest) -> ModelReply:
        reply = super().complete(request)
        data = json.loads(request.user)
        if "translation" not in data:
            return reply
        asked = [k for k, name in NAMES.items() if f"in {name}" in true_condition(request)]
        found = words(" ".join(data["translation"].values()))
        good = all(found <= KNOWN[locale] for locale in asked)
        return replace(reply, text=json.dumps({**json.loads(reply.text), "all_supported": good}))


def about_after(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, model: Stub
) -> str | None:
    """The saved translation of the about text. None: the donor reads the original text."""
    job = save_about(engine, shelter, source, locale)
    found = run(engine, stub_tools(model), job)
    about, about_locale, translation = about_of(engine, shelter)
    assert (about, about_locale) == (source, locale)
    assert found.data["translation"]["error"] == (None if translation else "rejected")
    return None if translation is None else str(translation)


def card_after(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, model: Stub
) -> dict[str, str] | None:
    person = add_person(engine, shelter)
    card = {"role": ROLES[locale], "text": source}
    found = run(engine, stub_tools(model), save_card(engine, shelter, person, card, locale))
    _, role, text, card_locale, translation = card_of(engine, person)
    assert (role, text, card_locale) == (*card.values(), locale)
    assert found.data["translation"]["error"] == (None if translation else "rejected")
    return None if translation is None else dict(translation)


def campaign_after(
    engine: Engine, shelter: uuid.UUID, locale: str, parts: dict[str, str], model: Stub
) -> dict[str, str] | None:
    """The three translated parts. None: each part of the campaign has only the original text."""
    campaign = add_campaign(engine, shelter, parts, locale)
    found = run_translation(engine, shelter, campaign, stub_tools(model), parts, locale)
    saved = texts(engine, campaign)
    if found.data["translation"]["error"] is not None:
        assert found.data["translation"]["error"] == "rejected"
        assert saved == only_original(parts, locale)
        return None
    assert all(saved[column][locale] == parts[part] for part, column in COLUMNS.items())
    return {part: saved[column][OTHER[locale]] for part, column in COLUMNS.items()}
