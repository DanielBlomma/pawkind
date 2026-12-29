"""The days and the months of a translation (B-201). They have a capital letter in en and in ms, so
the name rule cannot read them. These rules refuse an other day or month. They cannot know if "Mei"
is a month or a person: the meaning check confirms that (first_words.py).

"May" and "March" are ordinary words too, in lower case and as the first word of a sentence. Two
small patterns read the clear uses. Else such a word of the translation is an ordinary word only
when the claim has all the days and the months of the source without it.
"""

import re
from collections import Counter
from typing import NamedTuple

from workflows.translations.lists import DAYS, LETTERS, MONTHS

DATES = DAYS | MONTHS
SPELLINGS = Counter(DATES.values())
ORDINARY = frozenset({"may", "march"})
# "open in may", "May is a month": a month, also in lower case.
MONTH_USE = re.compile(
    r"(?<=\bin )(?:may|march)\b|(?<=\b(?:since|until) )(?:may|march)\b"
    r"|\b(?:may|march)(?=\s+(?:\d|(?:is|was|has|will)\b))",
    re.IGNORECASE,
)
# "May we help?", "March with us": the first word is no month.
ORDINARY_USE = re.compile(
    r"may\s+(?:i|we|you|he|she|it|they|the|our|your|all|each|every)\b|march\s+(?:with|together)\b",
    re.IGNORECASE,
)


class DateWord(NamedTuple):
    word: str
    start: int

    @property
    def date(self) -> str:
        return DATES[self.word.lower()]


def date_words(text: str) -> list[DateWord]:
    """The words of the lists in a claim, in any letter case."""
    words = [DateWord(match[0], match.start()) for match in LETTERS.finditer(text)]
    return [word for word in words if word.word.lower() in DATES]


def clear_dates(text: str, first: str | None) -> list[DateWord]:
    """The words that are a day, a month or a name, and no ordinary word. first: the first word of
    the sentence.
    """
    months = {match.start() for match in MONTH_USE.finditer(text)}
    start = None if first is None else text.index(first)
    return [
        word
        for word in date_words(text)
        if word.word.lower() not in ORDINARY
        or word.start in months
        or not (word.word.islower() or word.start == start)
    ]


def source_dates(text: str, first: str | None) -> list[DateWord]:
    """The dates of the source claim. An unclear first word ("May visits") is here too: the meaning
    check must confirm its translation.
    """
    clear = clear_dates(text, first)
    unclear = [word for word in date_words(text) if word not in clear]
    kept = [w for w in unclear if not (w.word.islower() or ORDINARY_USE.match(text, w.start))]
    return kept + clear


def by_kind(words: list[DateWord]) -> tuple[list[str], list[str]]:
    """The days, and the months. The two languages can write the day and the month in a different
    sequence.
    """
    dates = [word.date for word in words]
    return [d for d in dates if d in DAYS], [d for d in dates if d in MONTHS]


def translated(words: list[DateWord], others: list[DateWord]) -> list[DateWord]:
    """The words without each one that the other text has with the same letters ("June" in ms). Such
    a word is a name that stays the same. "April" is the same in the two languages, so the rules
    cannot know, and it stays in the list.
    """
    same = Counter(word.word for word in others if SPELLINGS[word.date] > 1)
    found = []
    for word in words:
        if same[word.word] > 0:
            same[word.word] -= 1
        else:
            found.append(word)
    return found


def date_pair(
    source: str, source_first: str | None, text: str, first: str | None
) -> tuple[list[DateWord], list[DateWord]]:
    """The dates of the source claim, and the dates of its translation. first and source_first: the
    first words of the sentences.
    """
    known, found = source_dates(source, source_first), clear_dates(text, first)
    if by_kind(found) != by_kind(known):
        found = date_words(text)
    return translated(known, found), translated(found, known)


def in_sequence(found: list[str], source: list[str]) -> bool:
    """True when each item is in the source, in the same sequence, and not more times."""
    rest = iter(source)
    return all(item in rest for item in found)


def dates_agree(known: list[DateWord], found: list[DateWord]) -> bool:
    """True when the translation has no other day or month than the source claim."""
    return all(map(in_sequence, by_kind(found), by_kind(known)))
