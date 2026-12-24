"""B-18 K3: each tenant table has a shelter_id that is not null, and the database enforces it."""

import uuid

import pytest
from psycopg import errors
from sqlalchemy import Connection, Engine, exc, text

# The tenant-scoped tables that the orchestrator decided (not the list of the code).
TENANT_TABLES = {
    "members",
    "animals",
    "campaigns",
    "media_assets",
    "evidence",
    "campaign_revisions",
    "donation_simulations",
    "progress_updates",
    "model_results",
    "workflow_runs",
    "audit_events",
    "campaign_reports",  # B-26
    "team_members",  # B-75
}
REQUIRED = text(
    "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = :table"
    " AND is_nullable = 'NO' AND column_default IS NULL AND column_name <> 'shelter_id'"
)
DUMMY: dict[str, object] = {
    "jsonb": "{}",
    "ARRAY": "{}",
    "date": "2026-12-17",
    "timestamp with time zone": "2026-12-17",
}


def test_the_tables_with_a_required_shelter_id_are_the_tenant_tables(engine: Engine) -> None:
    with engine.connect() as connection:
        required = set(
            connection.scalars(
                text(
                    "SELECT table_name FROM information_schema.columns"
                    " WHERE column_name = 'shelter_id' AND is_nullable = 'NO'"
                )
            )
        )
        links = set(
            connection.execute(
                text(
                    "SELECT kcu.table_name, ccu.table_name, ccu.column_name"
                    " FROM information_schema.table_constraints tc"
                    " JOIN information_schema.key_column_usage kcu USING (constraint_name)"
                    " JOIN information_schema.constraint_column_usage ccu USING (constraint_name)"
                    " WHERE tc.constraint_type = 'FOREIGN KEY' AND kcu.column_name = 'shelter_id'"
                )
            )
        )

    assert required == TENANT_TABLES
    assert {tuple(link) for link in links} == {(table, "shelters", "id") for table in TENANT_TABLES}


def insert(connection: Connection, table: str, shelter_id: uuid.UUID | None) -> None:
    columns = connection.execute(REQUIRED, {"table": table})
    values = {
        name: uuid.uuid4() if kind == "uuid" else DUMMY.get(kind, "1") for name, kind in columns
    }
    values["shelter_id"] = shelter_id
    names = ", ".join(values)
    marks = ", ".join(f":{name}" for name in values)
    connection.execute(text(f"INSERT INTO {table} ({names}) VALUES ({marks})"), values)


@pytest.mark.parametrize("table", sorted(TENANT_TABLES))
def test_the_database_refuses_a_row_without_shelter_id(engine: Engine, table: str) -> None:
    with engine.connect() as connection, pytest.raises(exc.IntegrityError) as error:
        insert(connection, table, None)

    assert isinstance(error.value.orig, errors.NotNullViolation)
    assert error.value.orig.diag.column_name == "shelter_id"


def test_the_database_refuses_an_unknown_shelter_and_accepts_a_real_one(engine: Engine) -> None:
    with engine.begin() as connection:
        shelter = connection.scalar(
            text(
                "INSERT INTO shelters (id, slug, name, location)"
                " VALUES (gen_random_uuid(), 's', 'S', 'johor') RETURNING id"
            )
        )
        insert(connection, "animals", shelter)
    with engine.connect() as connection, pytest.raises(exc.IntegrityError) as error:
        insert(connection, "animals", uuid.uuid4())

    assert isinstance(error.value.orig, errors.ForeignKeyViolation)
    assert error.value.orig.diag.constraint_name == "fk_animals_shelter_id_shelters"
