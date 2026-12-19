"""The isolation check of the update endpoint of a shelter (B-32, #2129).

A member of each seed shelter and the moderator try each shelter and each seed campaign. Only a
member adds an update to a published campaign of its own shelter. A refused request keeps nothing.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.isolation_campaigns import NO_ACCESS, NOT_FOUND, answer
from tests.api.login import client_of
from tests.api.test_shelter_donations_tenant import OWNER, SHELTERS
from tests.api.updates import post_update, update_counts


def updates_check(client: TestClient, engine: Engine) -> None:
    members = {s: client_of(client, engine, s) for s in [*SHELTERS, None]}
    before = update_counts(engine)
    for member_of, member in members.items():
        for shelter in SHELTERS:
            for campaign, owner in OWNER.items():
                if member_of == shelter == owner:
                    continue
                expected = NOT_FOUND if member_of == shelter else NO_ACCESS
                assert answer(post_update(member, shelter, campaign)) == expected
    assert update_counts(engine) == before
    for campaign, owner in OWNER.items():
        status = post_update(members[owner], owner, campaign).status_code
        assert status == (409 if campaign in ("tompok-skin-treatment", "gebu-dental-care") else 201)
