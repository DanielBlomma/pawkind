"""The isolation check of the provenance endpoint of a shelter (B-32, #2129).

A member of each seed shelter and the moderator try each shelter and each seed campaign. Only a
member reads the provenance of a campaign of its own shelter. The demo shelter is not open here.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.isolation_campaigns import NO_ACCESS, NOT_FOUND, answer
from tests.api.login import client_of
from tests.api.provenance import provenance_of
from tests.api.test_shelter_donations_tenant import OWNER, SHELTERS
from tests.api.updates import post_update


def provenance_check(client: TestClient, engine: Engine) -> None:
    members = {s: client_of(client, engine, s) for s in [*SHELTERS, None]}
    for campaign, owner in OWNER.items():  # Each published campaign gets an approval.
        post_update(members[owner], owner, campaign)
    for member_of, member in members.items():
        for shelter in SHELTERS:
            for campaign, owner in OWNER.items():
                response = provenance_of(member, campaign, shelter)
                if member_of != shelter:
                    assert answer(response) == NO_ACCESS, (member_of, shelter, campaign)
                elif owner != shelter:
                    assert answer(response) == NOT_FOUND, (member_of, shelter, campaign)
                else:
                    assert response.status_code == 200, (member_of, shelter, campaign)
