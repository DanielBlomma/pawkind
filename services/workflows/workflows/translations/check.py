"""The fact check of a translation (#2132, #3242). It accepts only a reply that it can confirm.

The reply must be the JSON of the parts (title, story and need), each 1 to 1,000 characters
(Parts of services/api), with each field name one time. It must not repeat all three source
parts, and each part must be in the target language (a part with only names, codes or amounts
is permitted). Then the check splits the source and the translation into claims (at the end of a
sentence, and at "and", "but", "or", "dan", "tetapi", "atau" and "serta"). Both must have the
same number of claims, and each claim of the translation must agree with the claim of the source
at the same position:
- Numbers: each number (digits, or a number word from 0 to 12) is in the source claim. A claim
  with a number phrase that the check does not read (for example "dua belas") is refused.
- Places: each known place (in any letter case) is the same place in the source claim.
- Names: each other word with a capital letter is a word of the source claim, or a common word.
  Thus a new name is refused, also as the first word of a sentence.
- Medical facts: the claim has the same medical groups, each with or without a negation before
  it, so that "needs surgery without an injection" cannot become "needs an injection without
  surgery".
- Negation: the claim has the same number of negations.
A good translation that the check cannot confirm is refused too: then the campaign keeps the
original text, which is the safe result. The rules find only the words of their lists. Thus a
second model call then checks the meaning of each claim (supported), and the workflow saves the
translation only when that check confirms each claim.
"""

import json
from collections import Counter
from typing import Any

from app.campaigns.schemas import Locale
from app.shelter_campaigns.schemas import Parts
from pydantic import ValidationError

from workflows.translations.lists import (
    CLAIM_END,
    COMMON,
    DIGITS,
    LANGUAGE_WORDS,
    LETTERS,
    MEDICAL_PATTERNS,
    NEGATION,
    NUMBER_PHRASE,
    NUMBER_WORDS,
    PLACE_NAMES,
    PLACE_PATTERN,
)


def numbers(text: str) -> Counter[str]:
    found = [value.replace(",", "") for value in DIGITS.findall(text)]
    found += [NUMBER_WORDS[w] for w in LETTERS.findall(text.lower()) if w in NUMBER_WORDS]
    return Counter(found)


def medical(text: str) -> set[tuple[str, bool]]:
    """Each medical group of the claim, and True when a negation comes before it."""
    found = set()
    for group, pattern in MEDICAL_PATTERNS.items():
        for match in pattern.finditer(text):
            found.add((group, NEGATION.search(text, 0, match.start()) is not None))
    return found


def places(text: str) -> set[str]:
    return {PLACE_NAMES[name.lower()] for name in PLACE_PATTERN.findall(text)}


def new_names(source: str, text: str) -> set[str]:
    """The words with a capital letter outside the known places that are not in the source and
    not common words.
    """
    known = {word.lower() for word in LETTERS.findall(source)} | COMMON
    rest = PLACE_PATTERN.sub(" ", text)
    return {w for w in LETTERS.findall(rest) if not w.islower() and w.lower() not in known}


def agrees(source: str, claim: str) -> bool:
    """True when the translated claim has no fact that the source claim does not have."""
    return not (
        NUMBER_PHRASE.intersection(w.lower() for w in LETTERS.findall(claim))
        or numbers(claim) - numbers(source)
        or places(claim) - places(source)
        or new_names(source, claim)
        or medical(claim) != medical(source)
        or len(NEGATION.findall(claim)) != len(NEGATION.findall(source))
    )


def claims(text: str) -> list[str]:
    found = (claim.strip() for claim in CLAIM_END.split(text))
    return [claim for claim in found if claim]


def adds_a_fact(source: str, text: str) -> bool:
    pairs = (claims(source), claims(text))
    return len(pairs[0]) != len(pairs[1]) or not all(map(agrees, *pairs))


def in_language(source: str, text: str, target: Locale) -> bool:
    """True when the part is in the target language, or has only names, codes and amounts. A name
    or a code is a word with a capital letter that the source has too.
    """
    kept = {word for word in LETTERS.findall(source) if not word.islower()}
    words = [word.lower() for word in LETTERS.findall(text) if word not in kept]
    hits = {locale: sum(w in found for w in words) for locale, found in LANGUAGE_WORDS.items()}
    other = "en" if target == "ms" else "ms"
    return not words or hits[target] > hits[other]


def same_text(source: Parts, parts: Parts) -> bool:
    """True when the reply repeats all three source parts: that is no translation."""
    return all(
        " ".join(a.lower().split()) == " ".join(b.lower().split())
        for a, b in zip(source.model_dump().values(), parts.model_dump().values(), strict=True)
    )


def unique(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    """The JSON object, or ValueError when a field name comes two times."""
    found = dict(pairs)
    if len(found) != len(pairs):
        raise ValueError("A field name comes two times")
    return found


def checked(source: Parts, reply: str, target: Locale) -> Parts | None:
    """The translated parts, or None when the reply has the wrong structure, repeats the source,
    is not in the target language or adds a fact.
    """
    try:
        parts = Parts.model_validate(json.loads(reply, object_pairs_hook=unique))
    except (ValueError, ValidationError):
        return None
    texts = ["\n".join(p.model_dump().values()) for p in (source, parts)]
    translated = parts.model_dump().values()
    if same_text(source, parts) or not all(in_language(texts[0], p, target) for p in translated):
        return None
    return None if adds_a_fact(*texts) else parts


def supported(reply: str) -> bool:
    """True only when the meaning check of the model is exactly {"all_supported": true}."""
    try:
        verdict = json.loads(reply, object_pairs_hook=unique)
    except ValueError:
        return False
    return (
        isinstance(verdict, dict)
        and set(verdict) == {"all_supported"}
        and verdict["all_supported"] is True
    )
