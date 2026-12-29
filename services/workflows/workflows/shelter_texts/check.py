"""The fact check of a translation of shelter texts (B-148). It uses the rules of the campaign
check (translations/check.py) and accepts only a reply that it can confirm:

- The reply is a JSON object with the parts of the source, each field name one time, and each
  part 1 to LIMITS characters after the strip. It must not repeat all the source parts.
- Each part is in the target language, as in the campaign check. A role often has no common word
  of either language (for example "Founder", "Pengasas"). Such a role passes here, and the
  meaning check of the model confirms its language.
- Each part adds no fact to the same source part (adds_a_fact), so a fact cannot move from the
  text to the role. A role is a label that starts with a capital letter, so the check reads its
  first letter in lower case: "Pengasas" is no new name. A day or a month at the start ("May
  helper") keeps its capital letter, because "may" is an ordinary word.
"""

import json
from typing import Any

from app.campaigns.schemas import Locale
from app.shelter_pages.translation_contract import LIMITS

from workflows.translations.check import adds_a_fact, in_language, unique
from workflows.translations.dates import DATES
from workflows.translations.lists import LANGUAGE_WORDS, LETTERS

Parts = dict[str, str]


def parsed(source: Parts, reply: str) -> Parts | None:
    """The parts of the reply, or None when the structure is not the structure of the source."""
    try:
        found: Any = json.loads(reply, object_pairs_hook=unique)
    except ValueError:
        return None
    if not isinstance(found, dict) or set(found) != set(source):
        return None
    parts = {key: value.strip() for key, value in found.items() if isinstance(value, str)}
    fits = all(0 < len(parts.get(key, "")) <= LIMITS[key] for key in source)
    return parts if fits and all(map(storable, parts.values())) else None


def storable(text: str) -> bool:
    """True when PostgreSQL can keep the text: no NUL character and no unpaired surrogate."""
    try:
        text.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return "\x00" not in text


def same_text(source: Parts, parts: Parts) -> bool:
    """True when the reply repeats all the source parts: that is no translation."""

    def plain(text: str) -> str:
        return " ".join(text.lower().split())

    return all(plain(source[key]) == plain(parts[key]) for key in source)


def no_common_word(source: str, text: str) -> bool:
    """True when the text has no common word of en or ms (the words of the source names apart)."""
    kept = {word for word in LETTERS.findall(source) if not word.islower()}
    words = {word.lower() for word in LETTERS.findall(text) if word not in kept}
    return not any(words & found for found in LANGUAGE_WORDS.values())


def in_target(source: str, key: str, text: str, target: Locale) -> bool:
    if key == "role" and no_common_word(source, text):
        return True
    return in_language(source, text, target)


def as_label(key: str, text: str) -> str:
    """The text of a part for the fact check, with the role as a label in lower case. A day or a
    month keeps its capital letter.
    """
    first = LETTERS.match(text)
    is_date = first is not None and first[0].lower() in DATES
    return text if key != "role" or is_date else text[:1].lower() + text[1:]


def fact_texts(source: Parts, parts: Parts) -> list[tuple[str, str]]:
    """The source and the translation of each part, as the fact check compares them."""
    return [(as_label(key, text), as_label(key, parts[key])) for key, text in source.items()]


def checked(source: Parts, reply: str, target: Locale) -> Parts | None:
    """The translated parts, or None when the reply has the wrong structure, repeats the source,
    is not in the target language or adds a fact.
    """
    parts = parsed(source, reply)
    if parts is None or same_text(source, parts):
        return None
    whole = "\n".join(source.values())
    if not all(in_target(whole, key, text, target) for key, text in parts.items()):
        return None
    return None if any(adds_a_fact(*pair) for pair in fact_texts(source, parts)) else parts
