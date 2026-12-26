"""Texts for the tests of the first word of a sentence (B-191), and the stub that names each of
them for the meaning check.
"""

import json
from typing import Any

from tests.translations import Replies, stub_of

# (the English sentence, the Malay sentence). Each first word is an ordinary word that is not in
# the list COMMON, and each one comes only one time.
SENTENCES = [
    ("Volunteers feed the cats every day.", "Sukarelawan memberi makan kucing setiap hari."),
    ("Doctors look at the old dogs.", "Doktor melihat anjing yang tua."),
    ("Animals sleep in the office.", "Haiwan tidur di pejabat."),
    ("Visitors can play with the cats.", "Pelawat boleh bermain dengan kucing."),
    ("Students read to the dogs.", "Pelajar membaca kepada anjing."),
    ("Blankets keep the cats warm.", "Selimut memanaskan badan kucing."),
    ("Neighbours bring food for the dogs.", "Jiran membawa makanan untuk anjing."),
    ("Rain floods the large yard.", "Hujan membanjiri halaman yang luas."),
    ("Many cats wait for a home.", "Banyak kucing menunggu rumah."),
    ("Yesterday we washed the dogs.", "Semalam kami memandikan anjing."),
    ("Families take the dogs home.", "Keluarga membawa pulang anjing."),
    ("Medicine is very expensive.", "Ubat sangat mahal."),
    ("Children read to the cats.", "Kanak-kanak membaca kepada kucing."),
]


def first(sentence: str) -> str:
    return sentence.split()[0]


def entry(word: str, source_word: str, is_name: Any = False, position: Any = 1) -> dict[str, Any]:
    """The reply of the meaning check for one first word."""
    return {"position": position, "word": word, "source_word": source_word, "is_name": is_name}


def verdict(*entries: dict[str, Any]) -> str:
    """The meaning check confirms the meaning, and replies these entries for the first words."""
    return json.dumps({"all_supported": True, "first_words": list(entries)}, ensure_ascii=False)


def confirming(reply: dict[str, str], *entries: dict[str, Any]) -> Replies:
    return stub_of(reply, verdict(*entries))
