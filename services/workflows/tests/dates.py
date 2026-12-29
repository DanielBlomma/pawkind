"""The days and the months for the tests of B-201, and the stub that confirms each new one."""

from typing import Any

from tests.first_words import confirming, entry
from tests.translations import Replies, stub_of

DAYS = [
    ("Monday", "Isnin"),
    ("Tuesday", "Selasa"),
    ("Wednesday", "Rabu"),
    ("Thursday", "Khamis"),
    ("Friday", "Jumaat"),
    ("Saturday", "Sabtu"),
    ("Sunday", "Ahad"),
]
MONTHS = [
    ("January", "Januari"),
    ("February", "Februari"),
    ("March", "Mac"),
    ("April", "April"),
    ("May", "Mei"),
    ("June", "Jun"),
    ("July", "Julai"),
    ("August", "Ogos"),
    ("September", "September"),
    ("October", "Oktober"),
    ("November", "November"),
    ("December", "Disember"),
]
# A sentence with each day and each month inside it: {"en": (sentence, word), "ms": ...}.
INSIDE = [
    {"en": (f"We are open on {en}.", en), "ms": (f"Kami buka pada hari {ms}.", ms)}
    for en, ms in DAYS
] + [
    {"en": (f"We are open in {en}.", en), "ms": (f"Kami buka pada bulan {ms}.", ms)}
    for en, ms in MONTHS
]


def dated(reply: dict[str, str], *pairs: tuple[str, str], is_name: Any = False) -> Replies:
    """The stub gives the reply, and an entry for each (word, source word). A word that is the same
    in the two languages is not new, so the meaning check does not ask about it.
    """
    new = [(word, source) for word, source in pairs if word != source]
    if not new:
        return stub_of(reply)
    entries = [entry(word, source, is_name, n) for n, (word, source) in enumerate(new, 1)]
    return confirming(reply, *entries)
