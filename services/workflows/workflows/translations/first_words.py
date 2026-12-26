"""The names of a translation, and the first word of a sentence.

A new word with a capital letter inside a sentence is a new name (new_names). But the first word of
a sentence always has a capital letter: "Volunteers" to "Sukarelawan" is a good translation, and
"Hope" to "Harapan" changes a name. The rules cannot separate them. Thus the workflow gives such a
word to the meaning check (first_words). For each word, the model must reply which source word it
translates, and that it is no name. Code checks the reply (confirmed): a missing or wrong reply, or
a source word that the source writes as a name, refuses the translation.
"""

import re
from dataclasses import dataclass
from itertools import count
from typing import Any

from workflows.translations.lists import (
    ABBREVIATION,
    CLAIM_END,
    COMMON,
    LETTERS,
    PLACE_PATTERN,
    UNIT,
)

# A word with its hyphens, for example "Kanak-kanak".
HYPHEN = r"[-\u2010\u2011]"
WORD = re.compile(rf"[^\W\d_]+(?:{HYPHEN}[^\W\d_]+)*")
# A word, a number or a code with its hyphens.
TOKEN = re.compile(rf"\w+(?:{HYPHEN}\w+)*")
# The signs and one list mark before the first word: "- ", "1) " or "a) ", also with a quotation
# mark after it.
MARK = re.compile(r"\W*(?:(?:\d+|[^\W\d_])\)\W*)?")
FIRST = re.compile(rf"{MARK.pattern}({WORD.pattern})")


@dataclass(frozen=True)
class Claim:
    text: str
    # True at the start of a sentence: not after ";", "and" or an abbreviation ("Dr.").
    starts_sentence: bool


@dataclass(frozen=True)
class FirstWord:
    """A first word that the model must confirm, with its claim and its source claim."""

    word: str
    source: str
    translation: str
    # The words of the source claim that it can translate (ordinary_words).
    source_words: frozenset[str]


def before_a_name(claim: str) -> bool:
    """True when a name can come after the period of the claim: after a title, a short form of an
    address ("Dr.", "Kg.") or an initial. An initial is a capital letter at the start of the claim
    or after a word with a capital letter ("A. Lee", "Siti A. Rahman"), not "vitamin C.".
    """
    if ABBREVIATION.search(claim) and not UNIT.search(claim):
        return True
    tokens = TOKEN.findall(MARK.sub("", claim, count=1))
    letter = re.split(HYPHEN, tokens[-1])[-1] if tokens else ""
    if len(letter) != 1 or not letter.isupper() or not claim.endswith(letter):
        return False
    # The word before the letter, also with a hyphen: "Jean-luc A." and "J-P.".
    before = tokens[-1] if tokens[-1] != letter else "".join(tokens[-2:-1])
    return before == "" or before[0].isupper()


def claims(text: str) -> list[Claim]:
    """The claims of a part. A separator with no word before it, for example a line break after
    "Dr.", does not start a sentence when the separator before it did not.
    """
    found = []
    start, starts_sentence = 0, True
    for end in CLAIM_END.finditer(text):
        before = text[start : end.start()].strip()
        found.append(Claim(before, starts_sentence))
        start = end.end()
        if re.search(r"\w", before):
            starts_sentence = end[0] in "!?:" or (end[0] in ".\n" and not before_a_name(before))
        else:
            starts_sentence = starts_sentence and end[0] in ".!?:\n"
    found.append(Claim(text[start:].strip(), starts_sentence))
    return [claim for claim in found if claim.text]


def new_names(source: str, text: str) -> set[str]:
    """The words with a capital letter outside the known places that are not in the source and
    not common words.
    """
    known = {word.lower() for word in LETTERS.findall(source)} | COMMON
    rest = PLACE_PATTERN.sub(" ", text)
    return {w for w in LETTERS.findall(rest) if not w.islower() and w.lower() not in known}


def first_word(claim: Claim) -> str | None:
    """The word that starts a sentence, when only its first letter is a capital letter and it does
    not start a known place.
    """
    match = FIRST.match(claim.text)
    if match is None or not claim.starts_sentence:
        return None
    word = match[1]
    in_place = PLACE_PATTERN.match(claim.text, match.start(1)) is not None
    return word if word[0].isupper() and word[1:].islower() and not in_place else None


def unsure_word(source: Claim, claim: Claim) -> str | None:
    """The first word of the claim, when the rules cannot know if it is a new name."""
    word = first_word(claim)
    return word if word is not None and new_names(source.text, word) else None


def ordinary_words(source: Claim) -> frozenset[str]:
    """The words of a source claim that can be ordinary words: a word in lower case, or the first
    word of the sentence. A word with a capital letter inside the sentence is a name, and the
    letter of a list mark is no word.
    """
    words = WORD.findall(MARK.sub("", source.text, count=1))
    found = {word for word in words if word.islower()}
    first = first_word(source)
    # "Hope loves Hope": the second place shows that the first word is a name.
    if first is not None and words.count(first) == 1:
        found.add(first)
    return frozenset(found)


def first_words(texts: list[tuple[str, str]]) -> list[FirstWord]:
    """Each word that the model must confirm. The texts are the pairs that passed the fact check, so
    the source and the translation have the same number of claims.
    """
    return [
        FirstWord(word, source.text, claim.text, ordinary_words(source))
        for pair in texts
        for source, claim in zip(*map(claims, pair), strict=True)
        if (word := unsure_word(source, claim)) is not None
    ]


def confirmed(reply: Any, words: list[FirstWord]) -> bool:
    """True only when the reply has exactly one correct entry for each word, in the sequence. The
    position (from 1) shows which place of the word an entry is for.
    """
    return (
        isinstance(reply, list)
        and len(reply) == len(words)
        and all(map(confirms, reply, count(1), words))
    )


def confirms(entry: Any, position: int, word: FirstWord) -> bool:
    return (
        isinstance(entry, dict)
        and set(entry) == {"position", "word", "source_word", "is_name"}
        and type(entry["position"]) is int
        and entry["position"] == position
        and entry["word"] == word.word
        and entry["is_name"] is False
        and isinstance(entry["source_word"], str)
        and entry["source_word"] in word.source_words
    )
