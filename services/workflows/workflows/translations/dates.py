"""The days and the months of a translation (B-201). They have a capital letter in en and in ms, so
the name rule cannot read them. These rules refuse an other day or month. They cannot know if "Mei"
is a month or a person: the meaning check confirms that (first_words.py).

The patterns below can read the use of a word in a wrong way. Thus a word is proven only when each
word of the source that it can translate has the same letters (is_proven). All other words are a
question to the model.

"May" and "March" are ordinary words too, in lower case and as the first word of a sentence. Small
patterns read the clear uses. An unclear use is no proof: in lower case, the source has no month
there. In the translation, it is an ordinary word only when the claim has all the days and the
months of the source without it. The model must confirm that too. A first word
before an other word than a name ("May visits") is ordinary only when the source has no date.
"""

import re
from typing import Literal, NamedTuple

from workflows.translations.lists import DAYS, LETTERS, MONTHS

DATES = DAYS | MONTHS
DATE = "|".join(DATES)
ORDINARY = frozenset({"may", "march"})
# A clear month, also in lower case: "open in may.", "from march to June", "May is a month". But
# "the cats that come in may need help" is no month, and a comma shows nothing: "this may, for
# example, help".
MONTH_USE = re.compile(
    r"\b(?:(?:in|since|until|till|from|by|before|after|during|between|for)\s+"
    r"(?:(?:early|mid|late|next|last|this)\s+)?|(?:early|mid|late|next|last|this|to(?=\s+may))\s+)"
    r"(may|march)(?=\s*(?:$|[^\w\s,])"
    r"|\s+(?:\d|(?:i|we|you|he|she|it|they|the|our|to|until|till|onwards?)\b))"
    r"|\b(may|march)(?=\s+(?:\d|(?:is|was|has|will)\b)"
    rf"|\s*(?:to\b|until\b|till\b|[-\u2010-\u2014])\s*(?:{DATE})\b)",
    re.IGNORECASE,
)
# "May we help?", "March with us": the first word is clearly no month.
ORDINARY_USE = re.compile(
    r"may\s+(?:i|we|you|he|she|it|they|the|our|your|all|each|every)\b|march\s+(?:with|together)\b",
    re.IGNORECASE,
)
# "from June to march", "dari Jun hingga Mac", "June-march": the two words are clearly dates.
RANGE = re.compile(
    rf"\b(?:from|dari|daripada|mulai)\s+({DATE})\s+(?:to|until|till|hingga|sehingga|sampai|ke)\s+"
    rf"({DATE})\b|\b({DATE})\s*[-\u2010-\u2014]\s*({DATE})\b",
    re.IGNORECASE,
)
# The words of each language. "April", "September" and "November" are words of the two languages.
EN = frozenset(word for word, date in DATES.items() if word in (date, f"{date}s"))
SAME = frozenset({"april", "september", "november"})
MS = (frozenset(DATES) - EN) | SAME


def words_of(language: frozenset[str], kind: dict[str, str]) -> str:
    return "|".join(sorted(language & kind.keys()))


# "in June", "bulan Jun", "on Sunday" and "hari Ahad" are clearly dates. But a word of the other
# language is no date ("in Mei"), and a month after "on", "hari" or "pada" can be a name ("setiap
# hari Mei Ling").
EN_DATE = r"since|until|till|every|each|next|last|this"
MS_DATE = r"sejak|hingga|sehingga|setiap"
DATE_USE = re.compile(
    rf"\b(?:{EN_DATE}|in|early|mid|late|during|through|throughout)\s+({words_of(EN, MONTHS)})\b"
    rf"|\b(?:{EN_DATE}|on)\s+({words_of(EN, DAYS)})\b"
    rf"|\b(?:{MS_DATE}|bulan|awal|akhir|pertengahan|semasa|sepanjang)\s+({words_of(MS, MONTHS)})\b"
    rf"|\b(?:{MS_DATE}|hari|pada)\s+({words_of(MS, DAYS)})\b",
    re.IGNORECASE,
)
# "June 3" and "3 Jun".
DAY_NUMBER = re.compile(rf"\b({DATE})(?=\s*\d)|(?<=\d)\s*({DATE})\b", re.IGNORECASE)
# "April as our first month", "called June our first month", "Jun sebagai bulan pertama": the text
# says that the word is a date. But "April is here most days" does not.
MONTH_OR_DAY = r"\s+(?:a|the|our|your|my|their|its)\s+(?:\w+\s+){0,2}(?:month|day)\b"
CALLED_DATE = re.compile(
    rf"\b({DATE})\s+(?:as|is|was){MONTH_OR_DAY}|\b(?:call|called)\s+({DATE}){MONTH_OR_DAY}"
    rf"|\b({DATE})\s+(?:sebagai|ialah|adalah)\s+(?:bulan|hari)\b",
    re.IGNORECASE,
)
# "We thank June", "bantu June", "named June": the word is clearly a name.
NAME_USE = re.compile(
    r"\b(?:thank|thanks|help|feed|named|called|bersama|bantu|membantu|bernama"
    r"|kasih\s+(?:ke)?pada)\s+$",
    re.IGNORECASE,
)
# After these words, it is a name only when the other text shows it: "helping June flood victims" is
# a month.
WEAK_NAME_USE = re.compile(
    r"\b(?:with|thanked|thanking|helps|helped|helping|feeds|fed|feeding|kepada|tolong|makan)\s+$",
    re.IGNORECASE,
)
Use = Literal["name", "weak name", "date", "unclear"]


class DateWord(NamedTuple):
    word: str
    start: int
    use: Use

    @property
    def date(self) -> str:
        return DATES[self.word.lower()]

    def supports(self, other: "DateWord") -> bool:
        """True when the other word can translate this word. A clear name must keep its letters, and
        it is no clear date.
        """
        uses = {self.use, other.use}
        if "name" in uses and ("date" in uses or self.word != other.word):
            return False
        return self.date == other.date


def starts(pattern: re.Pattern[str], text: str) -> set[int]:
    """The start of each word that a group of the pattern finds."""
    groups = range(1, pattern.groups + 1)
    return {match.start(group) for match in pattern.finditer(text) for group in groups}


def use_of(text: str, match: re.Match[str]) -> Use:
    start = match.start()
    if start in starts(DAY_NUMBER, text) | starts(RANGE, text) | starts(CALLED_DATE, text):
        return "date"
    if NAME_USE.search(text, 0, start) and not match[0].islower():
        return "name"
    if start in starts(DATE_USE, text):
        return "date"
    return "weak name" if WEAK_NAME_USE.search(text, 0, start) else "unclear"


def date_words(text: str) -> list[DateWord]:
    """The words of the lists in a claim, in any letter case."""
    return [
        DateWord(match[0], match.start(), use_of(text, match))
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
    months = starts(MONTH_USE, text) | starts(RANGE, text)
    at_start = first is not None and word.start == text.index(first)
    return (word.word.islower() or at_start) and word.start not in months


def starts_ordinary(text: str, first: str) -> bool:
    """True when the first word is "May" or "March" and no clear month: "May we open in May"."""
    words = [word for word in date_words(text) if word.start == text.index(first)]
    return any(is_unclear(text, first, word) for word in words)


def source_dates(text: str, first: str | None) -> list[DateWord]:
    """The dates of the source claim. An unclear first word ("May visits") is here too: the meaning
    check must confirm its translation.
    """
    return [
        word
        for word in date_words(text)
        if not is_ordinary(text, first, word) and word.word not in ORDINARY
    ]


def is_wish(text: str, word: DateWord) -> bool:
    """True when a name comes after the word: "May Milo find a home". A quotation mark can be
    before the name.
    """
    after = re.compile(rf"\s+['\"\u2018-\u201f\u00ab]*({LETTERS.pattern})").match(
        text, word.start + len(word.word)
    )
    return after is not None and after[1][0].isupper() and after[1].lower() not in DATES


def by_kind(words: list[DateWord]) -> tuple[list[DateWord], list[DateWord]]:
    """The days, and the months. The two languages can write the day and the month in a different
    sequence.
    """
    return [w for w in words if w.date in DAYS], [w for w in words if w.date in MONTHS]


def dates(words: list[DateWord]) -> list[list[str]]:
    return [[word.date for word in kind] for kind in by_kind(words)]


def without_same_names(
    known: list[DateWord], found: list[DateWord]
) -> tuple[list[DateWord], list[DateWord]]:
    """The words without each name that is the same in the two texts, because a name can change its
    place. Each name goes out with one name of the other text, and first with a clear name.
    """
    left, right = list(known), list(found)
    for uses in (("name", "name"), ("name", "weak name"), ("weak name", "name")):
        for name in [word for word in left if word.use == uses[0]]:
            same = [word for word in right if (word.word, word.use) == (name.word, uses[1])]
            if same:
                left.remove(name)
                right.remove(same[0])
    return left, right


class Dates(NamedTuple):
    # The days and the months of the source claim, and of its translation.
    known: list[DateWord]
    found: list[DateWord]
    # Each "may" and "march" that the rules read as an ordinary word.
    unclear: list[DateWord]


def date_pair(source: str, source_first: str | None, text: str, first: str | None) -> Dates:
    """The dates of the source claim and of its translation. first and source_first: the first words
    of the sentences.
    """
    known = source_dates(source, source_first)
    found = [word for word in date_words(text) if not is_ordinary(text, first, word)]
    known, found = without_same_names(known, found)
    clear = [word for word in found if not is_unclear(text, first, word)]
    unclear = [word for word in found if word not in clear]
    first_words = [word for word in unclear if not word.word.islower()]
    ordinary = not known or all(is_wish(text, word) for word in first_words)
    if not ordinary or dates(clear) != dates(known):
        return Dates(known, found, [])
    return Dates(known, clear, [word for word in unclear if word.word.islower()])


def is_proven(known: list[DateWord], word: DateWord, at_start: tuple[int, int]) -> bool:
    """True when the word needs no question to the model: each word of the source that it can
    translate has the same letters. A clear date is no proof for a name, and a name for no date. An
    unclear use is no proof for a clear name.
    "April" is the same in the two languages, so there the place must agree too: a month at the end
    is no proof for a person at the start. at_start: the start of the two sentences.
    """
    is_date = word.use == "date"
    same = [w for w in known if w.date == word.date and (w.use == "date") == is_date]
    if not same or any(w.word != word.word for w in same):
        return False
    if word.use == "name" and all(w.use == "unclear" for w in same):
        return False
    if is_date or word.word.lower() not in SAME:
        return True
    return any((w.start == at_start[0]) == (word.start == at_start[1]) for w in same)


def in_sequence(known: list[DateWord], found: list[DateWord]) -> bool:
    """True when a word of the source supports each word, in the same sequence, one time each."""
    rest = iter(known)
    return all(any(source.supports(word) for source in rest) for word in found)


def dates_agree(pair: Dates) -> bool:
    """True when the translation has no other day or month than the source claim."""
    return all(map(in_sequence, by_kind(pair.known), by_kind(pair.found)))
