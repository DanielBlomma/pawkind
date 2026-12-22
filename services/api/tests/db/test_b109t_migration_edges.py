"""B-109: each revision id occurs one time, and a repeated or reverted upgrade keeps the schema."""

import re
from collections import Counter

from alembic import command
from sqlalchemy import URL, create_engine, text

from tests.conftest import API_DIR, alembic_config

REVISION = re.compile(r'^revision[^=]*=\s*"([^"]+)"', re.MULTILINE)
STATE = text(
    "SELECT (SELECT version_num FROM alembic_version),"
    " to_regclass('visit_events') IS NOT NULL,"
    " EXISTS(SELECT 1 FROM information_schema.columns"
    " WHERE table_name = 'campaigns' AND column_name = 'published_at'),"
    " EXISTS(SELECT 1 FROM pg_trigger WHERE tgname = 'campaigns_published_at')"
)


def state(url: URL) -> tuple[str, bool, bool, bool]:
    engine = create_engine(url)
    try:
        with engine.connect() as connection:
            row = connection.execute(STATE).one()
        return row[0], row[1], row[2], row[3]
    finally:
        engine.dispose()


def test_each_revision_id_occurs_one_time() -> None:
    files = sorted((API_DIR / "migrations" / "versions").glob("*.py"))
    ids = [m for f in files for m in REVISION.findall(f.read_text())]

    assert len(ids) == len(files)
    assert [i for i, n in Counter(ids).items() if n > 1] == []


def test_a_second_upgrade_head_changes_nothing(empty_db: URL) -> None:
    config = alembic_config(empty_db)
    command.upgrade(config, "head")
    first = state(empty_db)

    command.upgrade(config, "head")

    assert state(empty_db) == first
    assert first[1:] == (True, True, True)


def test_downgrade_to_0008_and_upgrade_again(empty_db: URL) -> None:
    config = alembic_config(empty_db)
    command.upgrade(config, "head")

    command.downgrade(config, "0008")
    assert state(empty_db) == ("0008", False, False, False)
    command.upgrade(config, "head")

    assert state(empty_db)[1:] == (True, True, True)
