"""B-32 criterion 4: the provenance gives no secret and no private free text.

A secret-like value and a private text go into each stored place of the history of a campaign:
the job data, the prompt, the history and the error of the run, the facts and the text of a
revision, the text of an update and the reason of the moderator. The answer has none of them,
and no email, no password and no session token.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.login import PASSWORD
from tests.api.moderation import MODERATOR, moderator_of
from tests.api.provenance import MEMBER, PRIVATE, SECRET, drafted_and_rejected, provenance_of
from tests.api.shelter_campaigns import SHELTER, create, edit, member
from tests.api.updates import CAMPAIGN, post_update

DATA = {
    "api_key": SECRET,
    "prompt": f"{PRIVATE} {SECRET}",
    "facts": {"care_need": PRIVATE},
    "draft": {"model": "test-model-1", "parts": {"story": PRIVATE}, "secret": SECRET},
}
HISTORY = [{"node": "draft", "result": "error", "error": SECRET, "note": PRIVATE}]


def test_the_provenance_has_no_secret_and_no_private_text(
    client: TestClient, engine: Engine
) -> None:
    staff, moderator = member(client, engine), moderator_of(client, engine)
    job = {"data": DATA, "history": HISTORY, "error": SECRET}
    campaign = drafted_and_rejected(staff, moderator, engine, **job)
    edited = create(staff, care_need=PRIVATE, animal_name=PRIVATE[:50])["id"]
    assert edit(staff, edited).status_code == 201
    assert post_update(staff, SHELTER, CAMPAIGN, text=PRIVATE).status_code == 201
    tokens = [c.value for c in [*staff.cookies.jar, *moderator.cookies.jar]]
    assert tokens
    hidden = [SECRET, PRIVATE, PRIVATE[:50], MEMBER, MODERATOR, PASSWORD, *tokens]
    answers = [
        provenance_of(who, c, shelter)
        for c in (campaign, edited, CAMPAIGN)
        for who, shelter in ((staff, SHELTER), (moderator, None))
    ]
    assert {a.status_code for a in answers} == {200}
    assert sum(len(a.json()) for a in answers) == 2 * (3 + 0 + 1)
    for answer in answers:
        for value in hidden:
            assert value not in answer.text
