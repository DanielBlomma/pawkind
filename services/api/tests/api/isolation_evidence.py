"""The isolation checks of the evidence file (B-156 criterion 3, #2129).

A member of each seed shelter makes a draft with a file. Then each member and the moderator try
each shelter and each campaign. Only the owner member gets through, also for the demo shelter. A
refused upload changes no record and no file.
"""

from collections.abc import Callable

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine

from tests.api.evidence import answer, own, pdf_bytes, put, row
from tests.api.isolation_campaigns import NO_ACCESS, NOT_FOUND, world
from tests.api.isolation_photos import files

Call = Callable[[TestClient, str, str], Response]


def evidence_check(call: Call, own_status: int) -> Callable[[TestClient, Engine], None]:
    def check(client: TestClient, engine: Engine) -> None:
        members, campaigns = world(client, engine)
        for shelter, campaign in campaigns.items():
            assert put(members[shelter], campaign, pdf_bytes(), shelter).status_code == 204
        before = (
            [row(engine, c) for c in campaigns.values()],
            [(p, p.read_bytes()) for p in files(client)],
        )
        for member_of, member in members.items():
            for shelter in campaigns:
                for owner, campaign in campaigns.items():
                    got = call(member, shelter, campaign)
                    if member_of == shelter == owner:
                        assert got.status_code == own_status, got.text
                        continue
                    expected = NOT_FOUND if member_of == shelter else NO_ACCESS
                    assert answer(got) == expected, (member_of, shelter, owner)
        after = (
            [row(engine, c) for c in campaigns.values()],
            [(p, p.read_bytes()) for p in files(client)],
        )
        assert after == before

    return check


EVIDENCE_CHECKS = {
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/evidence": evidence_check(
        lambda m, s, c: m.get(own(c, s)), 200
    ),
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/evidence/status": evidence_check(
        lambda m, s, c: m.get(f"{own(c, s)}/status"), 200
    ),
    # Another file: the owner gets 409, because the first file stays.
    "PUT /shelters/{shelter_id}/campaigns/{campaign_id}/evidence": evidence_check(
        lambda m, s, c: put(m, c, pdf_bytes(300), s), 409
    ),
}
