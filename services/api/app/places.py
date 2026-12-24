"""The places of a shelter: the 13 states and 3 federal territories of Malaysia (#2749).

places.json is the one list of the ids. The web reads the same file; its labels are in the message
files of the web.
"""

import json
from pathlib import Path
from typing import Annotated

from pydantic import AfterValidator, WithJsonSchema

PLACES: tuple[str, ...] = tuple(json.loads((Path(__file__).parent / "places.json").read_text()))


def _known(value: str) -> str:
    if value not in PLACES:
        raise ValueError("Unknown place")
    return value


Place = Annotated[
    str, AfterValidator(_known), WithJsonSchema({"type": "string", "enum": list(PLACES)})
]
