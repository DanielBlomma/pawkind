"""B-156 criterion 3: only the members of the shelter of the campaign and the moderator open the
evidence file, and no public answer gives the file, its storage key or its name.
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.auth.scope import DEMO_SHELTER
from app.db.models import WorkflowRun
from app.main import app
from tests.api.donors import browser, donor_of
from tests.api.evidence import (
    NO_FILE,
    answer,
    moderation,
    own,
    pdf_bytes,
    put,
    row,
    send,
    set_status,
)
from tests.api.isolation import routes
from tests.api.login import client_of
from tests.api.moderation import moderator_of
from tests.api.shelter_campaigns import SHELTER, create, end_translation, member, path
from tests.api.test_contract import assert_agrees_with_the_schema

LOGIN = (401, {"detail": "Login required"})
NO_ACCESS = (403, {"detail": "No access to this shelter"})
MODERATOR_ONLY = (403, {"detail": "Moderator only"})
NAME = "vet-estimate.pdf"


@pytest.mark.parametrize("status", ["draft", "in_review", "published", "rejected"])
@pytest.mark.parametrize("shelter", [SHELTER, DEMO_SHELTER])
def test_only_the_shelter_and_the_moderator_open_the_file(
    client: TestClient, engine: Engine, shelter: str, status: str
) -> None:
    """Also the demo shelter, which is open for the campaign reads, keeps its files closed."""
    staff, moderator = member(client, engine, shelter), moderator_of(client, engine)
    other = member(client, engine, "island-animal-rescue")
    donor, visitor = donor_of(client), browser(client)
    campaign = create(staff, shelter)["id"]
    pdf = pdf_bytes()
    assert put(staff, campaign, pdf, shelter).status_code == 204
    set_status(engine, campaign, status)

    for who, url in [(staff, own(campaign, shelter)), (moderator, moderation(campaign))]:
        got = who.get(url)
        assert (got.status_code, got.content) == (200, pdf)
        assert got.headers["cache-control"] == "private, no-store"
        assert got.headers["x-content-type-options"] == "nosniff"
        assert got.headers["content-security-policy"] == "default-src 'none'; sandbox"
        assert got.headers["content-disposition"] == 'attachment; filename="evidence.pdf"'

    in_own_path = own(campaign, "island-animal-rescue")
    not_found = (404, {"detail": "Campaign not found"})
    for who, url, expected in [
        (visitor, own(campaign, shelter), LOGIN),
        (donor, own(campaign, shelter), NO_ACCESS),
        (other, own(campaign, shelter), NO_ACCESS),
        (other, in_own_path, not_found),
        (moderator, own(campaign, shelter), NO_ACCESS),
        (visitor, moderation(campaign), LOGIN),
        (donor, moderation(campaign), MODERATOR_ONLY),
        (other, moderation(campaign), MODERATOR_ONLY),
        (staff, moderation(campaign), MODERATOR_ONLY),
    ]:
        assert answer(who.get(url)) == expected, url
    for who in (visitor, donor, other):
        assert put(who, campaign, pdf, shelter).status_code in (401, 403)


def test_the_moderator_gets_404_without_a_file(client: TestClient, engine: Engine) -> None:
    campaign = create(member(client, engine))["id"]
    moderator = moderator_of(client, engine)
    assert answer(moderator.get(moderation(campaign))) == NO_FILE
    assert answer(moderator.get(moderation("bella-leg-surgery"))) == NO_FILE
    for unknown in ("no-such-campaign", "a%00b"):
        assert moderator.get(moderation(unknown)).status_code == 404


def test_the_queue_tells_which_evidence_has_a_file(
    client: TestClient, engine: Engine, media: Path
) -> None:
    staff = member(client, engine)
    with_file, without = create(staff)["id"], create(staff)["id"]
    assert put(staff, with_file, pdf_bytes()).status_code == 204
    send(staff, with_file)
    send(staff, without)
    moderator = moderator_of(client, engine)
    response = moderator.get("/moderation/queue")
    assert_agrees_with_the_schema("/moderation/queue", response)
    items = {c["id"]: c["evidence"] for c in response.json()["campaigns"]}
    assert [e["has_file"] for e in items[with_file]] == [True]
    assert [e["has_file"] for e in items[without]] == [False]
    storage_key = row(engine, with_file)[2]
    assert storage_key and storage_key not in response.text

    media.joinpath(storage_key).unlink()  # The storage lost the file.
    lost = moderator.get("/moderation/queue").json()["campaigns"]
    assert [e["has_file"] for c in lost for e in c["evidence"]] == [False, False]


def test_no_public_answer_gives_the_file_after_the_approval(
    client: TestClient, engine: Engine
) -> None:
    """Each GET route of the API without login, for an approved campaign of the demo shelter."""
    staff = member(client, engine, DEMO_SHELTER)
    campaign = create(staff, DEMO_SHELTER)["id"]
    assert put(staff, campaign, pdf_bytes(), DEMO_SHELTER).status_code == 204
    send(staff, campaign, DEMO_SHELTER)
    end_translation(engine, campaign)
    approved = moderator_of(client, engine).post(
        f"/moderation/campaigns/{campaign}/approve", json={"cause": "medical"}
    )
    assert approved.status_code == 204, approved.text
    storage_key = row(engine, campaign)[2]
    assert storage_key

    visitor, opened = browser(client), []
    for method, route, _ in routes(app):
        url = route.replace("{campaign_id}", campaign).replace("{shelter_id}", DEMO_SHELTER)
        url = url.replace("{shelter}", DEMO_SHELTER)
        if method != "GET" or "{" in url:
            continue
        response = visitor.get(url)
        assert not response.content.startswith(b"%PDF-"), url
        for secret in (NAME, storage_key, storage_key.rsplit("/", 1)[0]):
            assert secret not in response.text, url
        if response.status_code == 200:
            opened.append(route)
    assert "/campaigns/{campaign_id}" in opened and "/campaigns" in opened
    assert "/shelters/{shelter_id}/campaigns/{campaign_id}" in opened


def test_only_a_member_sees_the_name_of_the_file(client: TestClient, engine: Engine) -> None:
    """The campaign reads of the demo shelter are open (#2302), but without the evidence name."""
    staff = member(client, engine, DEMO_SHELTER)
    campaign = create(staff, DEMO_SHELTER)["id"]
    readers = [
        (staff, {"name": NAME, "type": "application/pdf"}),
        (browser(client), None),
        (member(client, engine), None),
        (client_of(client, engine, None), None),
    ]
    for who, expected in readers:
        answers = [who.get(path(campaign, DEMO_SHELTER))]
        answers.append(who.get(f"/shelters/{DEMO_SHELTER}/campaigns"))
        # No shared cache gives the answer of a member to a visitor.
        assert [a.headers["cache-control"] for a in answers] == ["private, no-store"] * 2
        one, listed = [a.json() for a in answers]
        assert [c["facts"]["evidence"] for c in (one, *listed)] == [expected, expected]
        assert one["facts"]["animal_name"] == "Milo"


def test_the_api_documentation_gives_no_demo_exception_for_the_file() -> None:
    answers = app.openapi()["paths"]["/shelters/{shelter_id}/campaigns/{campaign_id}/evidence"]
    for method in ("get", "put"):
        assert answers[method]["responses"]["401"]["description"] == "Login required."


def test_no_job_of_a_model_gets_the_file(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert put(staff, campaign, pdf_bytes()).status_code == 204
    assert staff.post(path(campaign, end="/draft")).status_code == 200
    send(staff, campaign)
    storage_key = row(engine, campaign)[2]
    with Session(engine) as session:
        jobs = [str(job.data) for job in session.scalars(select(WorkflowRun))]
    assert len(jobs) == 2 and storage_key
    assert all(storage_key not in job and "%PDF" not in job for job in jobs)
