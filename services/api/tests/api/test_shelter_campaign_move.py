"""B-22: a draft of the tab of the waiting time goes to the API after the approval. The create gets
the edited parts, and the campaign, revision 1 (the template) and revision 2 (the parts) are one
transaction, each revision with its audit event.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.shelter_campaigns import FACTS, PARTS, SHELTER, counts, member
from tests.api.test_shelter_campaign_audit import events

URL = f"/shelters/{SHELTER}/campaigns"


def test_the_create_with_edited_parts_makes_revision_2(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    created = staff.post(URL, json={"locale": "en", "facts": FACTS, "parts": PARTS})

    assert created.status_code == 201, created.text
    assert created.json()["revision"]["number"] == 2
    assert created.json()["revision"]["parts"] == PARTS
    email = "staff@selangor-stray-care.example"
    found = [(action, mail, number) for action, mail, number, _ in events(engine)]
    assert found == [("campaign.create", email, 1), ("campaign.edit", email, 2)]


def test_the_template_text_as_parts_makes_no_second_revision(
    client: TestClient, engine: Engine
) -> None:
    staff = member(client, engine)
    template = staff.post(URL, json={"locale": "en", "facts": FACTS}).json()["revision"]["parts"]
    again = staff.post(URL, json={"locale": "en", "facts": FACTS, "parts": template})

    assert again.status_code == 201
    assert again.json()["revision"]["number"] == 1


def test_bad_parts_change_nothing(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    before = counts(engine)
    bad = staff.post(URL, json={"locale": "en", "facts": FACTS, "parts": {**PARTS, "title": " "}})

    assert bad.status_code == 422
    assert counts(engine) == before
