"""The days and the months of a translation (B-201). They have a capital letter in en and in ms, so
the name rule cannot read them. These rules refuse an other day or month. They cannot know if "Mei"
is a month or a person: the meaning check confirms that (first_words.py).
"""

from workflows.translations.lists import DAYS, LETTERS, MONTHS

DATES = DAYS | MONTHS
# These months are ordinary words too: in lower case, and as the first word ("May we help?").
ORDINARY = frozenset({"may", "march"})


def date_words(text: str) -> list[str]:
    """The days and the months of a claim, in any letter case."""
    words = LETTERS.findall(text)
    return [word for word in words if word.lower() in DATES and word not in ORDINARY]


def same_date(source: str, word: str) -> frozenset[str]:
    """The words of the source claim that are the same day or month as the word."""
    date = DATES.get(word.lower())
    return frozenset(found for found in date_words(source) if DATES[found.lower()] == date)


def by_kind(words: list[str]) -> tuple[list[str], list[str]]:
    """The days, and the months. The two languages can write the day and the month in a different
    sequence.
    """
    lower = [word.lower() for word in words]
    return [DAYS[w] for w in lower if w in DAYS], [MONTHS[w] for w in lower if w in MONTHS]


def in_sequence(found: list[str], source: list[str]) -> bool:
    """True when each item is in the source, in the same sequence, and not more times."""
    rest = iter(source)
    return all(item in rest for item in found)


def dates_agree(source: str, text: str, first: str | None) -> bool:
    """True when the claim has no other day or month than the source claim. first: the first word of
    the sentence. "May" or "March" there can be an ordinary word, but only when the claim keeps all
    the days and the months of the source without it. The meaning check must confirm it then.
    """
    known, found = date_words(source), date_words(text)
    if first is not None and first.lower() in ORDINARY and by_kind(found[1:]) == by_kind(known):
        return True
    return all(map(in_sequence, by_kind(found), by_kind(known)))
