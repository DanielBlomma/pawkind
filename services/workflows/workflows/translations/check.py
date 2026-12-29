"""The fact check of a translation (#2132, #3242). It accepts only a reply that it can confirm.

The reply must be the JSON of the parts (title, story and need), each 1 to 1,000 characters
(Parts of services/api), with each field name one time. It must not repeat all three source
parts, and each part must be in the target language (a part with only names, codes or amounts
is permitted). The rules know a language only by the words of LANGUAGE_WORDS. They do not refuse a
part with none of these words, for example "Haiwan tidur.": then the meaning check must confirm the
target language (prompt.py). A capital word of the list counts too, so "The haiwan tidur." is
refused. A known limit: a name with such a word ("Sukarelawan suka The Dog House.") can refuse a
good translation. Then the check splits each source part and its translation into claims (at the end
of a sentence, and at "and", "but", "or", "dan", "tetapi", "atau" and "serta", but not inside a word
with hyphens, for example "black-and-white"). Both must have the same number of claims, and each
claim of the translation must agree with the claim of the source at the same position:
- Numbers: each number (digits, or a number word from 0 to 12) is in the source claim. A claim
  with a number phrase that the check does not read (for example "dua belas") is refused.
- Places: each known place (in any letter case) is the same place in the source claim.
- Names: each other word with a capital letter is a word of the source claim, or a common word.
  Thus a new name inside a sentence is refused. The first word of a sentence always has a capital
  letter, so the rules cannot know if it is a name. The meaning check must confirm that it is an
  ordinary word (first_words.py), or the translation is refused.
- Days and months: they have a capital letter in the two languages, for example "Sunday" and
  "Ahad". Each day and month of the claim is in the source claim, and they have the same sequence
  (dates.py). An other day or month is refused, also as the first word of a sentence. "Mei" and
  "May" are names too, so the meaning check must confirm that a new day or month is no name. "May"
  and "March" can be ordinary words ("May we help?"): then the rule for days and months does not
  apply to them.
- Medical facts: the claim has the same medical groups, each with or without a negation before
  it, so that "needs surgery without an injection" cannot become "needs an injection without
  surgery".
- Negation: the claim has the same number of negations.
A good translation that the check cannot confirm is refused too: then the campaign keeps the
original text, which is the safe result. A known limit: a word with hyphens on one side, and
separate words with a conjunction on the other side, can give different numbers of claims, as in
"black-and-white cats" and "kucing hitam dan putih". When the numbers differ, the check refuses the
translation. Without a dictionary, the rules cannot separate this from an added claim ("kucing hitam
dan anjing").
The rules find only the words of their lists. Thus a second model call then checks the meaning of
each claim (supported), and the workflow saves the translation only when that check confirms the
target language, each claim, each new day and month, and each first word that the rules do not know.
"""

import json
from collections import Counter
from collections.abc import Iterable
from typing import Any

from app.campaigns.schemas import Locale
from app.shelter_campaigns.schemas import Parts
from pydantic import ValidationError

from workflows.translations.dates import DATES, dates_agree
from workflows.translations.first_words import (
    Claim,
    FirstWord,
    claim_dates,
    claims,
    confirmed,
    new_names,
    unsure_word,
    without_first,
)
from workflows.translations.lists import (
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


def agrees(source: Claim, claim: Claim) -> bool:
    """True when the translated claim has no fact that the source claim does not have. The first
    word that only the meaning check can confirm does not count as a name here.
    """
    text = claim.text
    word = unsure_word(source, claim)
    names = new_names(source.text, without_first(text, word))
    return not (
        NUMBER_PHRASE.intersection(w.lower() for w in LETTERS.findall(text))
        or numbers(text) - numbers(source.text)
        or places(text) - places(source.text)
        or any(name.lower() not in DATES for name in names)
        or not dates_agree(*claim_dates(source, claim))
        or medical(text) != medical(source.text)
        or len(NEGATION.findall(text)) != len(NEGATION.findall(source.text))
    )


def adds_a_fact(source: str, text: str) -> bool:
    pairs = (claims(source), claims(text))
    return len(pairs[0]) != len(pairs[1]) or not all(map(agrees, *pairs))


def no_list_word(words: Iterable[str]) -> bool:
    """True when no word is in LANGUAGE_WORDS: then the rules cannot know the language."""
    lower = {word.lower() for word in words}
    return not any(lower & found for found in LANGUAGE_WORDS.values())


def in_language(source: str, text: str, target: Locale) -> bool:
    """True when the part is in the target language, or has only names, codes and amounts. A name
    or a code is a word with a capital letter that the source has too. Also True when the part has
    no word of the lists: then the meaning check must confirm the language.
    """
    if no_list_word(LETTERS.findall(text)):
        return True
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


def fact_texts(source: Parts, parts: Parts) -> list[tuple[str, str]]:
    """Each source part and its translation, as the fact check compares them."""
    return list(zip(source.model_dump().values(), parts.model_dump().values(), strict=True))


def checked(source: Parts, reply: str, target: Locale) -> Parts | None:
    """The translated parts, or None when the reply has the wrong structure, repeats the source,
    is not in the target language (in_language) or adds a fact.
    """
    try:
        parts = Parts.model_validate(json.loads(reply, object_pairs_hook=unique))
    except (ValueError, ValidationError):
        return None
    pairs = fact_texts(source, parts)
    whole = "\n".join(text for text, _ in pairs)
    if same_text(source, parts) or not all(in_language(whole, text, target) for _, text in pairs):
        return None
    return None if any(adds_a_fact(*pair) for pair in pairs) else parts


def supported(reply: str, words: list[FirstWord]) -> bool:
    """True only when the meaning check of the model is exactly {"all_supported": true}. With first
    words to confirm, the reply also has "first_words", and none of them is a name.
    """
    try:
        verdict = json.loads(reply, object_pairs_hook=unique)
    except ValueError:
        return False
    if not isinstance(verdict, dict) or verdict.pop("all_supported", None) is not True:
        return False
    if words and not confirmed(verdict.pop("first_words", None), words):
        return False
    return not verdict
