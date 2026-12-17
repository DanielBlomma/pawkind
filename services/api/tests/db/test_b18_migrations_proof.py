"""B-18 K1: the migrations go up and down on an empty database and leave nothing behind."""

from alembic import command
from sqlalchemy import URL, create_engine, text

from tests.db.conftest import alembic_config
from tests.db.test_seed import run_seed_command

# Each relation (table, index, sequence, view) and each type of the app in schema public.
OBJECTS = text(
    "SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace"
    " WHERE n.nspname = 'public' AND c.relname NOT IN ('alembic_version', 'alembic_version_pkc')"
    " UNION ALL SELECT t.typname FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace"
    " WHERE n.nspname = 'public' AND t.typrelid = 0 AND t.typelem = 0"
    " UNION ALL SELECT p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace"
    " WHERE n.nspname = 'public'"
)


def objects(url: URL) -> list[str]:
    engine = create_engine(url)
    try:
        with engine.connect() as connection:
            return sorted(connection.scalars(OBJECTS))
    finally:
        engine.dispose()


def test_upgrade_downgrade_upgrade_leaves_no_object_after_the_downgrade(empty_db: URL) -> None:
    config = alembic_config(empty_db)
    assert objects(empty_db) == []

    command.upgrade(config, "head")
    assert "shelters" in objects(empty_db)
    command.downgrade(config, "base")
    assert objects(empty_db) == []
    command.upgrade(config, "head")
    assert "donation_simulations" in objects(empty_db)


def test_downgrade_base_also_works_on_a_seeded_database(migrated_db: URL) -> None:
    run_seed_command(migrated_db)

    command.downgrade(alembic_config(migrated_db), "base")

    assert objects(migrated_db) == []
