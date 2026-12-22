"""The duplicate check of the review queue (B-33). See docs/abuse-controls.md.

A campaign is a possible duplicate of another campaign (any shelter, any status) when a story text
is the same after the spaces and the letter case, or when the photo has the same SHA-256. The check
only reads: it never changes, hides, blocks or rejects a campaign. Only the moderator decides.
"""

import uuid
from collections import defaultdict
from typing import Any

from sqlalchemy import bindparam, text
from sqlalchemy.orm import Session

from app.campaigns.search import JS_TRIM_CHARS

# One or more space characters of JavaScript trim(), also the no-break space, become one space.
SPACES = "[" + JS_TRIM_CHARS + "]+"


# The normal story texts of each campaign. A story that is not a JSON object has no texts.
TEXTS = """
    SELECT c.id, lower(btrim(regexp_replace(t.value, :spaces, ' ', 'g'), ' ')) AS story
    FROM campaigns AS c,
      jsonb_each_text(CASE WHEN jsonb_typeof(c.story) = 'object' THEN c.story ELSE '{}' END) AS t
"""

MATCHES = text(
    f"""
    WITH texts AS ({TEXTS})
    SELECT DISTINCT 'story' AS reason, mine.id AS campaign, theirs.id AS other
    FROM texts AS mine JOIN texts AS theirs ON theirs.story = mine.story AND theirs.id <> mine.id
    WHERE mine.id IN :ids AND mine.story <> ''
    UNION
    SELECT 'photo', mine.id, theirs.id
    FROM campaigns AS mine JOIN campaigns AS theirs
      ON theirs.photo_sha256 = mine.photo_sha256 AND theirs.id <> mine.id
    WHERE mine.id IN :ids
    """
).bindparams(bindparam("ids", expanding=True))

OTHERS = text(
    """
    SELECT c.id, c.slug, c.name, c.status, s.slug AS shelter_id, s.name AS shelter_name
    FROM campaigns AS c JOIN shelters AS s ON s.id = c.shelter_id
    WHERE c.id IN :ids ORDER BY c.created_at, c.id
    """
).bindparams(bindparam("ids", expanding=True))


def _ref(row: Any) -> dict[str, Any]:
    shelter = {"id": row.shelter_id, "name": row.shelter_name}
    return {"id": row.slug, "name": row.name, "status": row.status, "shelter": shelter}


def find(session: Session, ids: list[uuid.UUID]) -> dict[uuid.UUID, list[dict[str, Any]]]:
    """The possible duplicates of each campaign of ids: the reason and the other campaign, oldest
    other campaign first, the story before the photo.
    """
    if not ids:
        return {}
    matches = session.execute(MATCHES, {"ids": ids, "spaces": SPACES}).all()
    others = {m.other for m in matches}
    rows = session.execute(OTHERS, {"ids": list(others)}).all() if others else []
    order = {row.id: index for index, row in enumerate(rows)}
    refs = {row.id: _ref(row) for row in rows}
    found: dict[uuid.UUID, list[dict[str, Any]]] = defaultdict(list)
    for m in sorted(matches, key=lambda m: (order[m.other], m.reason != "story")):
        found[m.campaign].append({"reason": m.reason, "campaign": refs[m.other]})
    return found
