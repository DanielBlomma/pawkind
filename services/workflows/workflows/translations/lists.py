"""The word lists of the fact check of a translation (check.py), in en and ms."""

import re

from app.places import PLACES

CITIES = (
    "johor bahru",
    "george town",
    "shah alam",
    "petaling jaya",
    "klang",
    "ipoh",
    "seremban",
    "kota kinabalu",
    "kuching",
    "singapore",
)
# The hyphens inside a word: "-", the Unicode hyphen and the non-breaking hyphen.
HYPHEN = r"[-\u2010\u2011]"
# A conjunction that is a part of a word with hyphens ("black-and-white") does not end a claim.
CLAIM_END = re.compile(
    rf"[.!?;:](?!\d)|\n|(?<![^\W\d_]{HYPHEN})"
    rf"\b(?:and|but|or|dan|tetapi|atau|serta)\b(?!{HYPHEN}[^\W\d_])",
    re.IGNORECASE,
)
LETTERS = re.compile(r"[^\W\d_]+")
# A period after a title or a short form of an address does not end a sentence: "Dr. Tan" and
# "Kg. Baru" have a name after the period. Only "kg" in small letters is the unit ("5 kg.").
ABBREVIATION = re.compile(
    r"\b(?:dr|mr|mrs|ms|prof|en|tn|pn|hj|hjh|ust|ir|st|jln|(?-i:K[Gg]|kG)|sg|tmn|sdn)$",
    re.IGNORECASE,
)
# The letter of a vitamin is no initial: "vitamin C.", in en and in ms.
VITAMIN = re.compile(r"\bvitamin\W+\w$", re.IGNORECASE)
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
# The words of a number phrase that the check does not read, for example "dua belas" (12) or
# "twenty". A claim with one of them is refused.
NUMBER_PHRASE = frozenset(
    """
    thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty
    seventy eighty ninety hundred thousand million dozen half belas puluh ratus ribu juta seratus
    seribu sejuta lusin setengah separuh
    """.split()
)
# The days and the months in en and ms, in lower case, each with one id for the two languages. The
# plural of an English day ("on Sundays") is the same day.
DAYS = {
    word: en
    for en, ms in (
        ("monday", "isnin"),
        ("tuesday", "selasa"),
        ("wednesday", "rabu"),
        ("thursday", "khamis"),
        ("friday", "jumaat"),
        ("saturday", "sabtu"),
        ("sunday", "ahad"),
    )
    for word in (en, f"{en}s", ms)
}
MONTHS = {
    word: en
    for en, ms in (
        ("january", "januari"),
        ("february", "februari"),
        ("march", "mac"),
        ("april", "april"),
        ("may", "mei"),
        ("june", "jun"),
        ("july", "julai"),
        ("august", "ogos"),
        ("september", "september"),
        ("october", "oktober"),
        ("november", "november"),
        ("december", "disember"),
    )
    for word in (en, ms)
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
# One group for each medical fact. Only words with the same meaning share a group.
MEDICAL = {
    "surgery": r"\bsurg|\boperat|bedah|\boperasi",
    "fracture": r"\bfractur|\bbroken\b|\bbroke\b|\bpatah",
    "crack": r"\bcrack|\bretak",
    "vaccine": r"\bvaccin|\bvaksin",
    "injection": r"\binject|suntik",
    "sterilisation": r"\bsteril|\bspay|\bneuter|\bcastrat|mandul|\bkembiri",
    "infection": r"\binfect|jangkit",
    "cancer": r"\bcancer|\bkanser|\bbarah",
    "tumour": r"\btumou?r",
    "blind": r"\bblind|\bbuta\b",
    "deaf": r"\bdeaf|\bpekak",
    "amputation": r"\bamputa",
    "paralysis": r"\bparaly|\blumpuh",
    "fever": r"\bfever|\bdemam",
    "wound": r"\bwound|\bluka\b",
    "injury": r"\binjur|cedera",
    "worms": r"\bworms?\b|\bcacing",
    "fleas": r"\bfleas?\b|\bkutu",
    "ticks": r"\bticks?\b|\bsengkenit",
    "mange": r"\bmange\b|\bkurap",
    "virus": r"\bviru|\bviral\b",
    "parvovirus": r"\bparvo",
    "distemper": r"\bdistemper",
    "diabetes": r"\bdiabet|kencing manis",
    "kidney": r"\bkidney|\brenal\b|buah pinggang|\bginjal",
    "heart": r"\bheart\b|\bjantung",
    "pregnancy": r"\bpregnan|\bhamil|\bbunting",
    "medicine": r"\bmedicines?\b|\bmedications?\b|\bdrugs?\b|\bubat\b|\bpills?\b",
    "antibiotic": r"\bantibiot",
    "painkiller": r"\bpainkill|\bubat tahan sakit",
    "chemotherapy": r"\bchemo|\bkemo",
    "x-ray": r"\bx-?ray|\bsinar-?x",
    "vet": r"\bvets?\b|\bveterin|doktor haiwan",
    "anaemia": r"\bana?emi",
    "diarrhoea": r"\bdiarr|\bcirit",
}
MEDICAL_PATTERNS = {group: re.compile(pattern, re.IGNORECASE) for group, pattern in MEDICAL.items()}
# The places of shelters (app/places.json), some cities, and other names of the same place, in
# lower case. Each place has its own id: a city is not its state.
PLACE_NAMES = {place.replace("-", " "): place for place in PLACES} | {
    "pulau pinang": "penang",
    "malacca": "melaka",
    "kl": "kuala-lumpur",
    **{city: city.replace(" ", "-") for city in CITIES},
    "singapura": "singapore",
}
# The longest name first, so that "johor bahru" is one place and not "johor".
PLACE_PATTERN = re.compile(
    r"\b(?:" + "|".join(re.escape(n) for n in sorted(PLACE_NAMES, key=len, reverse=True)) + r")\b",
    re.IGNORECASE,
)
# Common words of each language, to know the language of a part.
LANGUAGE_WORDS = {
    "en": frozenset(
        """
        the a an is are was were and or but of to in on for with his her he she it they we you
        our your this that has have had needs need be can will not no from by at as after before
        now help please money pays pay cat dog years old his him very
        """.split()
    ),
    "ms": frozenset(
        """
        yang dan atau tetapi ini itu dia ia mereka kami kita anda untuk dengan di ke dari daripada
        pada ialah adalah ada akan boleh perlu tidak telah sudah sedang seekor kucing anjing tahun
        bantu wang membayar kepada juga masih selepas sebelum sekarang kini sangat
        """.split()
    ),
}
