"""The fixed templates. The model selects one id; code fills it with the facts of the shelter.

"standard" is the template of the prototype (make_draft), so the fallback is the same draft.
Each template has only the fields of the facts, thus a draft can have no other fact (#2132).
"""

from app.campaigns.schemas import Locale
from app.shelter_campaigns.schemas import Parts, StoredFacts
from app.shelter_campaigns.template import TEMPLATES, make_draft

STANDARD = "standard"
VARIANTS: dict[str, dict[Locale, dict[str, str]]] = {
    STANDARD: TEMPLATES,
    "warm": {
        "en": {
            "title": "{animal_name} needs your help: {care_need}",
            "story": "Meet {animal_name}, {species}.",
            "age": " Age: {age}.",
            "need": "With {target}, we can pay for: {care_need}",
        },
        "ms": {
            "title": "{animal_name} perlukan bantuan anda: {care_need}",
            "story": "Kenali {animal_name}, seekor {species}.",
            "age": " Umur: {age}.",
            "need": "Dengan {target}, kami boleh membayar untuk: {care_need}",
        },
    },
    "short": {
        "en": {
            "title": "{animal_name}: {care_need}",
            "story": "{animal_name} is {species}.",
            "age": " Age: {age}.",
            "need": "Target: {target}. For: {care_need}",
        },
        "ms": {
            "title": "{animal_name}: {care_need}",
            "story": "{animal_name} ialah seekor {species}.",
            "age": " Umur: {age}.",
            "need": "Sasaran: {target}. Untuk: {care_need}",
        },
    },
}


def render(template: str, locale: Locale, facts: StoredFacts) -> Parts:
    return make_draft(locale, facts, VARIANTS[template][locale])
