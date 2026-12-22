"""B-18 K4: the donation table keeps no card data and no free-text private details."""

from sqlalchemy import Engine, text

TEXT_TYPES = {
    "text",
    "character varying",
    "character",
    "json",
    "jsonb",
    "bytea",
    "ARRAY",
    "USER-DEFINED",
}


def test_the_donation_table_has_only_ids_the_amount_the_demo_flag_and_the_time(
    engine: Engine,
) -> None:
    with engine.connect() as connection:
        columns: dict[str, str] = dict(
            connection.execute(
                text(
                    "SELECT column_name, data_type FROM information_schema.columns"
                    " WHERE table_name = 'donation_simulations'"
                )
            ).all()
        )

    assert columns == {
        "id": "uuid",
        "shelter_id": "uuid",
        "campaign_id": "uuid",
        "amount": "numeric",
        "is_demo": "boolean",
        "created_at": "timestamp with time zone",
        "idempotency_key": "uuid",
        # B-120: the simulated payment method. A CHECK allows only 'duitnow_qr' and 'card'.
        "method": "character varying",
        # B-119: the link to the donor account and a hash of the claim token, no free text.
        "donor_id": "uuid",
        "claim_token_hash": "uuid",
    }
    others = {name: kind for name, kind in columns.items() if name != "method"}
    assert not TEXT_TYPES & set(others.values())
