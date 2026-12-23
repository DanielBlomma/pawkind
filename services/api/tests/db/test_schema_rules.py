from sqlalchemy import Engine, inspect

from app.db.tenancy import TENANT_SCOPED_TABLES

# moderators and login_sessions (B-19) have no shelter_id: the moderator has no shelter.
NOT_TENANT_SCOPED = {
    "shelters",
    "sponsor_preferences",
    "alembic_version",
    "moderators",
    "login_sessions",
    "donors",  # B-119: a donor gives to campaigns of many shelters.
    "donor_follows",  # B-119: it belongs to a donor.
    "decision_reasons",  # B-26: it belongs to an audit event, which has the shelter.
    "rate_limit_counts",  # B-33: the counts belong to a client, not to a shelter.
    "visit_events",  # B-72: an anonymous event of a browser tab, also for no shelter.
}


def test_each_table_is_tenant_scoped_or_a_known_exception(engine: Engine) -> None:
    tables = set(inspect(engine).get_table_names())

    assert TENANT_SCOPED_TABLES == tables - NOT_TENANT_SCOPED


def test_each_tenant_scoped_table_has_a_required_shelter_id(engine: Engine) -> None:
    inspector = inspect(engine)
    for table in TENANT_SCOPED_TABLES:
        columns = {column["name"]: column for column in inspector.get_columns(table)}
        assert columns["shelter_id"]["nullable"] is False, table
        links = {
            (tuple(fk["constrained_columns"]), fk["referred_table"], tuple(fk["referred_columns"]))
            for fk in inspector.get_foreign_keys(table)
        }
        assert (("shelter_id",), "shelters", ("id",)) in links, table


def test_the_donation_table_keeps_only_the_amount_and_its_links(engine: Engine) -> None:
    columns = {column["name"] for column in inspect(engine).get_columns("donation_simulations")}

    # No card data, no donor name, e-mail or phone, and no free-text message.
    assert columns == {
        "id",
        "shelter_id",
        "campaign_id",
        "amount",
        "is_demo",
        "created_at",
        "idempotency_key",
        "method",
        "donor_id",  # B-119: a link to the account, which has the email.
        "claim_token_hash",  # B-119: a hash of a random token of the browser, no donor data.
    }
