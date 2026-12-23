"""The fixed post templates of the Share kit. The model selects one id for each network; code
fills it with the approved facts as values (#2132).

The fields are only the facts {animal_name}, {species}, {care_need} and {target}, and {link}.
One pass puts the values in the template, so a "{...}" in a fact stays text (#2135).
"""

from typing import Literal

from app.campaigns.schemas import Locale
from app.shelter_campaigns.schemas import StoredFacts
from app.shelter_campaigns.template import FIELD, SPECIES, money

Network = Literal["facebook", "instagram", "tiktok"]
NETWORKS: tuple[Network, ...] = ("facebook", "instagram", "tiktok")
STANDARD = "standard"

Texts = dict[str, dict[Locale, str]]
TEMPLATES: dict[Network, Texts] = {
    "facebook": {
        STANDARD: {
            "en": "Help {animal_name}, {species}.\nThe money pays for: {care_need}\n"
            "Our target is {target}.\nDonate here: {link}",
            "ms": "Bantu {animal_name}, seekor {species}.\nWang ini membayar untuk: {care_need}\n"
            "Sasaran kami ialah {target}.\nDerma di sini: {link}",
        },
        "warm": {
            "en": "Meet {animal_name}, {species}.\nWith your help we can pay for: {care_need}\n"
            "Every gift counts towards {target}.\n{link}",
            "ms": "Kenali {animal_name}, seekor {species}.\n"
            "Dengan bantuan anda, kami boleh membayar untuk: {care_need}\n"
            "Setiap derma membantu ke arah {target}.\n{link}",
        },
        "short": {
            "en": "{animal_name} needs your help: {care_need}\nTarget: {target}\n{link}",
            "ms": "{animal_name} perlukan bantuan anda: {care_need}\nSasaran: {target}\n{link}",
        },
    },
    "instagram": {
        STANDARD: {
            "en": "Help {animal_name}, {species}.\nFor: {care_need}\nTarget: {target}\n"
            "Donate: {link}\n#PawKind",
            "ms": "Bantu {animal_name}, seekor {species}.\nUntuk: {care_need}\n"
            "Sasaran: {target}\nDerma: {link}\n#PawKind",
        },
        "warm": {
            "en": "This is {animal_name}, {species}.\nHelp us pay for: {care_need}\n"
            "Target: {target}\n{link}\n#PawKind #RescueAnimals",
            "ms": "Ini {animal_name}, seekor {species}.\nBantu kami membayar untuk: {care_need}\n"
            "Sasaran: {target}\n{link}\n#PawKind #SelamatkanHaiwan",
        },
        "short": {
            "en": "{animal_name}: {care_need}\nTarget: {target}\n{link}\n#PawKind",
            "ms": "{animal_name}: {care_need}\nSasaran: {target}\n{link}\n#PawKind",
        },
    },
    "tiktok": {
        STANDARD: {
            "en": "Help {animal_name}: {care_need}\nTarget: {target}\n{link}\n#PawKind",
            "ms": "Bantu {animal_name}: {care_need}\nSasaran: {target}\n{link}\n#PawKind",
        },
        "warm": {
            "en": "Say hi to {animal_name}, {species}!\nHelp with: {care_need}\n{link}\n#PawKind",
            "ms": "Kenali {animal_name}, seekor {species}!\nBantu untuk: {care_need}\n"
            "{link}\n#PawKind",
        },
        "short": {
            "en": "{animal_name} needs you.\nTarget: {target}\n{link}\n#PawKind",
            "ms": "{animal_name} perlukan anda.\nSasaran: {target}\n{link}\n#PawKind",
        },
    },
}


def render(network: Network, template: str, locale: Locale, facts: StoredFacts, link: str) -> str:
    """The post text. Each value is a plain value: the fill does not read it again."""
    values = {
        "animal_name": facts.animal_name,
        "species": SPECIES[locale][facts.species],
        "care_need": facts.care_need,
        "target": money(facts.target),
        "link": link,
    }
    return FIELD.sub(lambda match: values[match.group(1)], TEMPLATES[network][template][locale])
