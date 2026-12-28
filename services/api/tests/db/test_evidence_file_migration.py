"""B-156: migration 0018 keeps an old evidence row as it is, with no stored file."""

from alembic import command
from sqlalchemy import URL, create_engine, text

from tests.conftest import alembic_config

OLD = """
WITH s AS (INSERT INTO shelters (id, slug, name) VALUES (gen_random_uuid(), 's', 'S') RETURNING id),
a AS (INSERT INTO animals (id, shelter_id, name, species)
      SELECT gen_random_uuid(), id, 'Milo', 'cat' FROM s RETURNING id, shelter_id),
c AS (INSERT INTO campaigns (id, shelter_id, animal_id, slug, status, name)
      SELECT gen_random_uuid(), shelter_id, id, 'c', 'draft', '{"en": "Milo"}' FROM a
      RETURNING id, shelter_id)
INSERT INTO evidence (id, shelter_id, campaign_id, uri, content_type)
SELECT gen_random_uuid(), shelter_id, id, 'old.pdf', 'application/pdf' FROM c
"""


def test_an_old_row_has_no_stored_file(empty_db: URL) -> None:
    config = alembic_config(empty_db)
    command.upgrade(config, "0017")
    engine = create_engine(empty_db)
    try:
        with engine.begin() as connection:
            connection.execute(text(OLD))
        command.upgrade(config, "0018")
        with engine.connect() as connection:
            row = connection.execute(text("SELECT uri, storage_key FROM evidence")).one()
        assert tuple(row) == ("old.pdf", None)
        command.downgrade(config, "0017")
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT uri FROM evidence")) == "old.pdf"
    finally:
        engine.dispose()
