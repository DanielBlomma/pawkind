"""Helpers of the B-33 tests with malicious input: the values and a snapshot of all data."""

from collections import Counter
from urllib.parse import quote

from httpx2 import Response
from sqlalchemy import Engine, text

SQL = "x' OR '1'='1'; DROP TABLE campaigns; --"
# 48 characters, so that it also fits in the age of a campaign (50).
SCRIPT = "<script>alert(1)</script><img src=x onerror=a()>"
# Control characters inside the text, so that the strip of the spaces at the ends keeps them.
CONTROL = "a\x01b\x07c\x1b[31md\u202ee\x7ff\u200bg"
NUL = "a\x00b"
LARGE = "A" * 1_000_000  # For a request body.
LONG = "A" * 8192  # For a path, a query or a header: the client refuses a longer address.

# The values that the API keeps exactly, when the field takes free text.
KEPT = {"sql": SQL, "script": SCRIPT, "control": CONTROL}
# The values that each text field refuses.
REFUSED = {"nul": NUL, "large": LARGE}
ALL = {**KEPT, **REFUSED}
# The values for a path, a query or a header.
URL = {"sql": SQL, "script": SCRIPT, "control": CONTROL, "nul": NUL, "long": LONG}
# A header or a cookie cannot have control characters.
HEADER = {"sql": SQL, "script": SCRIPT, "long": LONG}

# The request counts change at each request of a limited endpoint (B-33 T1).
SKIP = ("alembic_version", "rate_limit_counts")


def seg(value: str) -> str:
    """The value as one path segment, so that the API gets it as it is (also a / or a ?)."""
    return quote(value, safe="")


def snapshot(engine: Engine) -> dict[str, dict[str, str]]:
    """Each row of each table as JSON text, by id."""
    with engine.connect() as connection:
        tables = connection.execute(
            text("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename")
        ).scalars()
        return {
            table: dict(
                connection.execute(
                    text(f'SELECT id::text, to_jsonb(t)::text FROM "{table}" t')
                ).all()
            )
            for table in tables
            if table not in SKIP
        }


def diff(before: dict[str, dict[str, str]], after: dict[str, dict[str, str]]) -> dict[str, str]:
    """The changes of each table that changed: "+N" new rows, "~N" changed rows, "-N" deleted."""
    changes = {}
    for table in before.keys() | after.keys():
        old, new = before.get(table, {}), after.get(table, {})
        count = Counter(
            {
                "+": len(new.keys() - old.keys()),
                "~": sum(1 for key in old.keys() & new.keys() if old[key] != new[key]),
                "-": len(old.keys() - new.keys()),
            }
        )
        if +count:
            changes[table] = " ".join(f"{sign}{n}" for sign, n in sorted((+count).items()))
    return changes


def refused(response: Response, status: int) -> None:
    """A clear refusal: the status and a JSON detail."""
    assert response.status_code == status, (response.status_code, response.text[:300])
    assert "detail" in response.json()
