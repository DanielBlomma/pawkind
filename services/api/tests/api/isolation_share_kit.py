"""The isolation check of the Share kit (B-139, #2129): a member gets only the Share kit of the
published campaigns of its own shelter. Everyone gets only the seed campaigns of the demo shelter.
A refused call adds no job.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.auth.scope import DEMO_SHELTER
from tests.api.isolation_campaigns import NO_ACCESS, NOT_FOUND, answer, world
from tests.api.share_kit import WEB, jobs, set_status
from tests.api.shelter_campaigns import path
from tests.api.test_shelter_donations_tenant import SHELTERS


def share_kit_check(client: TestClient, engine: Engine) -> None:
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("WEB_URL", WEB)
        members, campaigns = world(client, engine)
        for campaign in campaigns.values():
            set_status(engine, campaign, "published")
        for member_of, member in members.items():
            for shelter in SHELTERS:
                for owner, campaign in campaigns.items():
                    for retry in ("false", "true"):
                        url = path(campaign, shelter, "/share-kit")
                        response = member.get(url, params={"retry": retry})
                        if shelter not in (member_of, DEMO_SHELTER):
                            assert answer(response) == NO_ACCESS
                        elif owner != shelter:
                            assert answer(response) == NOT_FOUND
                        elif member_of != shelter:
                            # The demo shelter is open only for its seed campaigns.
                            assert answer(response) == NO_ACCESS
                        else:
                            assert response.json()["state"] == "in_progress"
        assert sorted(job.data["links"]["en"] for job in jobs(engine)) == sorted(
            f"{WEB}/en/campaigns/{campaign}" for campaign in campaigns.values()
        )
