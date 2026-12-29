"""The names of a translation, and the first word of a sentence.

A new word with a capital letter inside a sentence is a new name (new_names). But the first word of
a sentence always has a capital letter: "Volunteers" to "Sukarelawan" is a good translation, and
"Hope" to "Harapan" changes a name. The rules cannot separate them. Thus the workflow gives such a
word to the meaning check (first_words). For each word, the model must reply which source word it
translates, and that it is no name. Code checks the reply (confirmed): a missing or wrong reply, or
a source word that the source writes as a name, refuses the translation.

A new day or month goes to the meaning check in the same way, at each place in a sentence: "Mei" to
"May" is a month or a changed name. It is new when a word of the source claim that it can translate
has other letters or an other use (is_proven in dates.py). Its source word must be the same day or
month. A "may" in lower case is a question too: it can be a new month.
"""

import re
from dataclasses import dataclass
from itertools import count
from typing import Any

from workflows.translations.dates import Dates, date_pair, is_proven, is_unclear, starts_ordinary
from workflows.translations.lists import (
    ABBREVIATION,
    CLAIM_END,
    COMMON,
    HYPHEN,
    LETTERS,
    PLACE_PATTERN,
    VITAMIN,
)

# A word with its hyphens, for example "Kanak-kanak".
WORD = re.compile(rf"[^\W\d_]+(?:{HYPHEN}[^\W\d_]+)*")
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
    """A first word, a day or a month that the model must confirm, with its claim and its source
    claim.
    """

    word: str
    source: str
    translation: str
    # The words of the source claim that it can translate.
    source_words: frozenset[str]


def before_a_name(claim: str) -> bool:
    """True when a name can come after the period of the claim: after a title, a short form of an
    address ("Dr.", "Kg.") or an initial. A single capital letter is an initial ("A. Lee", "We
    thank A. Lee"), but not after "vitamin".
    """
    letter = re.search(r"\b[^\W\d_]$", claim)
    initial = letter is not None and letter[0].isupper() and VITAMIN.search(claim) is None
    return initial or ABBREVIATION.search(claim) is not None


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
    not common words. A day or a month is here too.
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


def without_first(text: str, word: str | None) -> str:
    """The claim without its first word, when the model must confirm that word."""
    return text if word is None else text.replace(word, " ", 1)


def claim_dates(source: Claim, claim: Claim) -> Dates:
    return date_pair(source.text, first_word(source), claim.text, first_word(claim))


def start_of(claim: Claim) -> int:
    """The place of the first word of the sentence, or -1."""
    first = first_word(claim)
    return -1 if first is None else claim.text.index(first)


def unsure_words(source: Claim, claim: Claim) -> list[FirstWord]:
    """Each word that the model must confirm, in the sequence of the text: the first word, each day
    and month that is not proven, and each unclear "may". A day or a month can translate only the
    same day or month, and an ordinary word only a word that is no clear date.
    """
    pair = claim_dates(source, claim)
    start = first_word(source)
    clear = {word.word for word in pair.known if not is_unclear(source.text, start, word)}
    ordinary = ordinary_words(source) - clear
    if start is not None and starts_ordinary(source.text, start):
        ordinary |= {start}
    found = {word.start: (word.word, ordinary) for word in pair.unclear}
    first = unsure_word(source, claim)
    if first is not None:
        found[claim.text.index(first)] = (first, ordinary)
    at_start = (start_of(source), start_of(claim))
    # A day or a month as the first word replaces the entry of the first word.
    for word in pair.found:
        found.pop(word.start, None)
        if not is_proven(pair.known, word, at_start):
            words = frozenset(known.word for known in pair.known if known.supports(word))
            found[word.start] = (word.word, words)
    return [
        FirstWord(word, source.text, claim.text, words)
        for _, (word, words) in sorted(found.items())
    ]


def first_words(texts: list[tuple[str, str]]) -> list[FirstWord]:
    """Each word that the model must confirm. The texts are the pairs that passed the fact check, so
    the source and the translation have the same number of claims.
    """
    return [
        word
        for pair in texts
        for source, claim in zip(*map(claims, pair), strict=True)
        for word in unsure_words(source, claim)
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
