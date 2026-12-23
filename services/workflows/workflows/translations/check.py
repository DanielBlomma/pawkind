"""The fact check of a translation (#2132, #3242). It accepts only a reply that it can confirm.

The reply must be the JSON of the parts (title, story and need), each 1 to 1,000 characters
(Parts of services/api). Then the translation must add no fact to the source text:
- Numbers: each number of the translation (digits, or a number word from 0 to 12) is in the source.
- Names and places: each word with a capital letter is a word of the source, or a common word
  of the list below. Thus a new name or a new place is refused, also as the first word of a
  sentence. A good translation that starts a sentence with an other word is refused too: then
  the campaign keeps the original text, which is the safe result.
- Medical facts: each medical group of the translation (for example surgery or pembedahan) is
  in the source.
- Negation: the translation has the same number of negations as the source, so that "does not
  need surgery" cannot become "needs surgery".
"""

import json
import re
from collections import Counter

from app.shelter_campaigns.schemas import Parts
from pydantic import ValidationError

LETTERS = re.compile(r"[^\W\d_]+")
DIGITS = re.compile(r"\d+(?:[.,]\d+)*")
NEGATION = re.compile(
    r"\b(?:not|no|never|none|nothing|nobody|cannot|without"
    r"|tidak|tak|bukan|tiada|tanpa|belum|jangan|takkan)\b|n['’]t\b",
    re.IGNORECASE,
)
NUMBER_WORDS = {
    **dict.fromkeys(["zero", "kosong", "sifar"], "0"),
    **dict.fromkeys(["one", "satu"], "1"),
    **dict.fromkeys(["two", "dua"], "2"),
    **dict.fromkeys(["three", "tiga"], "3"),
    **dict.fromkeys(["four", "empat"], "4"),
    **dict.fromkeys(["five", "lima"], "5"),
    **dict.fromkeys(["six", "enam"], "6"),
    **dict.fromkeys(["seven", "tujuh"], "7"),
    **dict.fromkeys(["eight", "lapan"], "8"),
    **dict.fromkeys(["nine", "sembilan"], "9"),
    **dict.fromkeys(["ten", "sepuluh"], "10"),
    **dict.fromkeys(["eleven", "sebelas"], "11"),
    "twelve": "12",
}
# Common words that can start a sentence or a title in en and ms. They are no name and no place.
COMMON = frozenset(
    """
    a an the he she it they we you i his her its their our your this that these those there here
    and but so or because if when after before now today then also only still soon every each all
    with for to in on at by from of as while since please help meet thank thanks donate support
    give let can will could would should is are was were has have had be needs need what who how
    why where age target funding money care food love home cat dog cats dogs
    dia ia mereka kami kita anda saya ini itu dengan untuk kepada di ke dari daripada pada selepas
    sebelum apabila bila kini sekarang hari sila bantu bantulah kenali terima kasih dan tetapi
    jadi kerana sebab jika kalau setiap semua sasaran umur wang dana derma sokong sokongan berikan
    mari juga hanya masih bersama boleh akan perlu memerlukan ada telah sudah sedang seekor ialah
    adalah nama namanya kucing anjing makanan rumah penjagaan kasih sayang
    """.split()
)
MEDICAL = {
    "surgery": r"\bsurg|\boperat|bedah|\boperasi",
    "fracture": r"\bfractur|\bbroken\b|\bbroke\b|\bpatah|\bretak",
    "vaccine": r"\bvaccin|\bvaksin",
    "injection": r"\binject|suntik",
    "sterilisation": r"\bsteril|\bspay|\bneuter|\bcastrat|mandul|\bkembiri",
    "infection": r"\binfect|jangkit",
    "cancer": r"\bcancer|\btumou?r|\bkanser|\bbarah",
    "blind": r"\bblind|\bbuta\b",
    "deaf": r"\bdeaf|\bpekak",
    "amputation": r"\bamputa",
    "paralysis": r"\bparaly|\blumpuh",
    "fever": r"\bfever|\bdemam",
    "wound": r"\bwound|\binjur|\bluka\b|cedera",
    "parasite": r"\bworms?\b|\bcacing|\bfleas?\b|\bticks?\b|\bkutu|\bmange\b|\bkurap",
    "virus": r"\bviru|\bviral\b|\bparvo|\bdistemper",
    "diabetes": r"\bdiabet|kencing manis",
    "kidney": r"\bkidney|\brenal\b|buah pinggang|\bginjal",
    "heart": r"\bheart\b|\bjantung",
    "pregnancy": r"\bpregnan|\bhamil|\bbunting",
    "medicine": r"\bmedic|\bdrugs?\b|\bubat|\bpills?\b|\bantibiot",
    "chemotherapy": r"\bchemo|\bkemo",
    "x-ray": r"\bx-?ray|\bsinar-?x",
    "vet": r"\bvets?\b|\bveterin|doktor haiwan",
    "anaemia": r"\bana?emi",
    "diarrhoea": r"\bdiarr|\bcirit",
}
MEDICAL_PATTERNS = {group: re.compile(pattern, re.IGNORECASE) for group, pattern in MEDICAL.items()}


def numbers(text: str) -> Counter[str]:
    found = [value.replace(",", "") for value in DIGITS.findall(text)]
    found += [NUMBER_WORDS[w] for w in LETTERS.findall(text.lower()) if w in NUMBER_WORDS]
    return Counter(found)


def medical(text: str) -> set[str]:
    return {group for group, pattern in MEDICAL_PATTERNS.items() if pattern.search(text)}


def new_names(source: str, text: str) -> set[str]:
    """The words with a capital letter that are not in the source and not common words."""
    known = {word.lower() for word in LETTERS.findall(source)} | COMMON
    return {w for w in LETTERS.findall(text) if not w.islower() and w.lower() not in known}


def adds_a_fact(source: str, text: str) -> bool:
    return bool(
        numbers(text) - numbers(source)
        or new_names(source, text)
        or medical(text) - medical(source)
        or len(NEGATION.findall(text)) != len(NEGATION.findall(source))
    )


def checked(source: Parts, reply: str) -> Parts | None:
    """The translated parts, or None when the reply has the wrong structure or adds a fact."""
    try:
        parts = Parts.model_validate(json.loads(reply))
    except (ValueError, ValidationError):
        return None
    texts = ["\n".join(p.model_dump().values()) for p in (source, parts)]
    return None if adds_a_fact(*texts) else parts
