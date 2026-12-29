"""The days and the months of a translation (B-201). They have a capital letter in en and in ms, so
the name rule cannot read them. These rules refuse an other day or month. They cannot know if "Mei"
is a month or a person: the meaning check confirms that (first_words.py).

"May" and "March" are ordinary words too, in lower case and as the first word of a sentence. Small
patterns read the clear uses. An unclear use is no proof: in lower case, the source has no month
there. In the translation, it is an ordinary word only when the claim has all the days and the
months of the source without it.
"""

import re
from typing import NamedTuple

from workflows.translations.lists import DAYS, LETTERS, MONTHS

DATES = DAYS | MONTHS
ORDINARY = frozenset({"may", "march"})
# A clear month, also in lower case: "open in may.", "in early may we open", "May is a month". But
# "the cats that come in may need help" is no month.
MONTH_USE = re.compile(
    r"\b(?:in|since|until)\s+(?:(?:early|mid|late)\s+)?(?P<after>may|march)"
    r"(?=\s*(?:$|[^\w\s])|\s+(?:\d|(?:i|we|you|he|she|it|they|the|our)\b))"
    r"|\b(?P<before>may|march)(?=\s+(?:\d|(?:is|was|has|will)\b))",
    re.IGNORECASE,
)
# "May we help?", "March with us": the first word is clearly no month.
ORDINARY_USE = re.compile(
    r"may\s+(?:i|we|you|he|she|it|they|the|our|your|all|each|every)\b|march\s+(?:with|together)\b",
    re.IGNORECASE,
)
# "We thank June", "kepada June": a word after one of these words is clearly a name.
NAME_USE = re.compile(
    r"\b(?:thank|thanks|help|feed|with|kepada|dengan|bersama|bantu|membantu)\s+$", re.IGNORECASE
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


def is_ordinary(text: str, first: str | None, word: DateWord) -> bool:
    """True for a clear ordinary first word. first: the first word of the sentence."""
    at_start = first is not None and word.start == text.index(first)
    return at_start and ORDINARY_USE.match(text, word.start) is not None


def is_unclear(text: str, first: str | None, word: DateWord) -> bool:
    """True for a "may" or "march" that can be a month or an ordinary word."""
    if word.word.lower() not in ORDINARY:
        return False
    months = {max(m.start("after"), m.start("before")) for m in MONTH_USE.finditer(text)}
    at_start = first is not None and word.start == text.index(first)
    return (word.word.islower() or at_start) and word.start not in months


def source_dates(text: str, first: str | None) -> list[DateWord]:
    """The dates of the source claim. An unclear first word ("May visits") is here too: the meaning
    check must confirm its translation.
    """
    return [
        word
        for word in date_words(text)
        if not is_ordinary(text, first, word) and word.word not in ORDINARY
    ]


def by_kind(words: list[DateWord]) -> tuple[list[str], list[str]]:
    """The days, and the months. The two languages can write the day and the month in a different
    sequence.
    """
    dates = [word.date for word in words]
    return [d for d in dates if d in DAYS], [d for d in dates if d in MONTHS]


def names(text: str, words: list[DateWord]) -> set[DateWord]:
    """The words that are clearly a name."""
    return {word for word in words if NAME_USE.search(text, 0, word.start)}


def date_pair(
    source: str, source_first: str | None, text: str, first: str | None
) -> tuple[list[DateWord], list[DateWord]]:
    """The dates of the source claim, and the dates of its translation. first and source_first: the
    first words of the sentences.
    """
    known = source_dates(source, source_first)
    found = [word for word in date_words(text) if not is_ordinary(text, first, word)]
    # A name that is the same in the two texts is no date.
    sides = names(source, known), names(text, found)
    same = set.intersection(*({name.word for name in side} for side in sides))
    known = [word for word in known if word not in sides[0] or word.word not in same]
    found = [word for word in found if word not in sides[1] or word.word not in same]
    clear = [word for word in found if not is_unclear(text, first, word)]
    return known, clear if by_kind(clear) == by_kind(known) else found


def in_sequence(found: list[str], source: list[str]) -> bool:
    """True when each item is in the source, in the same sequence, and not more times."""
    rest = iter(source)
    return all(item in rest for item in found)


def dates_agree(known: list[DateWord], found: list[DateWord]) -> bool:
    """True when the translation has no other day or month than the source claim."""
    return all(map(in_sequence, by_kind(found), by_kind(known)))
