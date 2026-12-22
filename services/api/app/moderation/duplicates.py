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

# One statement, so that the match and the data of the other campaign come from one snapshot.
# The oldest other campaign first, and the story before the photo.
MATCHES = text(
    f"""
    WITH texts AS ({TEXTS}),
    matches AS (
      SELECT 'story' AS reason, mine.id AS campaign, theirs.id AS other
      FROM texts AS mine JOIN texts AS theirs ON theirs.story = mine.story AND theirs.id <> mine.id
      WHERE mine.id IN :ids AND mine.story <> ''
      UNION
      SELECT 'photo', mine.id, theirs.id
      FROM campaigns AS mine JOIN campaigns AS theirs
        ON theirs.photo_sha256 = mine.photo_sha256 AND theirs.id <> mine.id
      WHERE mine.id IN :ids
    )
    SELECT m.reason, m.campaign, c.slug, c.name, c.status,
      s.slug AS shelter_id, s.name AS shelter_name
    FROM matches AS m
      JOIN campaigns AS c ON c.id = m.other
      JOIN shelters AS s ON s.id = c.shelter_id
    ORDER BY c.created_at, c.id, m.reason = 'photo'
    """
).bindparams(bindparam("ids", expanding=True))


def find(session: Session, ids: list[uuid.UUID]) -> dict[uuid.UUID, list[dict[str, Any]]]:
    """The possible duplicates of each campaign of ids: the reason and the other campaign."""
    found: dict[uuid.UUID, list[dict[str, Any]]] = defaultdict(list)
    if not ids:
        return found
    for row in session.execute(MATCHES, {"ids": ids, "spaces": SPACES}):
        shelter = {"id": row.shelter_id, "name": row.shelter_name}
        other = {"id": row.slug, "name": row.name, "status": row.status, "shelter": shelter}
        found[row.campaign].append({"reason": row.reason, "campaign": other})
    return found
