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
# "We thank June", "kepada June": the word after one of these words is clearly a name. But "with
# June 3" is a date.
NAME_USE = re.compile(
    r"\b(?:thank|thanks|help|feed|with|kepada|bersama|bantu|membantu)\s+([^\W\d_]+)(?!\w|\s+\d)",
    re.IGNORECASE,
)


class DateWord(NamedTuple):
    word: str
    start: int
    is_name: bool

    @property
    def date(self) -> str:
        return DATES[self.word.lower()]

    def supports(self, other: "DateWord") -> bool:
        """True when the other word can translate this word. A name must keep its letters."""
        same = self.word == other.word or not (self.is_name or other.is_name)
        return same and self.date == other.date


def date_words(text: str) -> list[DateWord]:
    """The words of the lists in a claim, in any letter case."""
    names = {match.start(1) for match in NAME_USE.finditer(text) if not match[1].islower()}
    return [
        DateWord(match[0], match.start(), match.start() in names)
        for match in LETTERS.finditer(text)
        if match[0].lower() in DATES
    ]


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


def by_kind(words: list[DateWord]) -> tuple[list[DateWord], list[DateWord]]:
    """The days, and the months. The two languages can write the day and the month in a different
    sequence.
    """
    return [w for w in words if w.date in DAYS], [w for w in words if w.date in MONTHS]


def dates(words: list[DateWord]) -> list[list[str]]:
    return [[word.date for word in kind] for kind in by_kind(words)]


def date_pair(
    source: str, source_first: str | None, text: str, first: str | None
) -> tuple[list[DateWord], list[DateWord]]:
    """The dates of the source claim, and the dates of its translation. first and source_first: the
    first words of the sentences.
    """
    known = source_dates(source, source_first)
    found = [word for word in date_words(text) if not is_ordinary(text, first, word)]
    # A clear name that is the same in the two texts can change its place.
    names = [{word.word for word in side if word.is_name} for side in (known, found)]
    same = names[0] & names[1]
    known, found = (
        [word for word in side if not (word.is_name and word.word in same)]
        for side in (known, found)
    )
    clear = [word for word in found if not is_unclear(text, first, word)]
    return known, clear if dates(clear) == dates(known) else found


def in_sequence(known: list[DateWord], found: list[DateWord]) -> bool:
    """True when a word of the source supports each word, in the same sequence, one time each."""
    rest = iter(known)
    return all(any(source.supports(word) for source in rest) for word in found)


def dates_agree(known: list[DateWord], found: list[DateWord]) -> bool:
    """True when the translation has no other day or month than the source claim."""
    return all(map(in_sequence, by_kind(known), by_kind(found)))
