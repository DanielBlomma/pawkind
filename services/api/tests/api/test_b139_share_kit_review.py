"""B-139: the faults of the buddy review. The demo shelter is open only for its seed campaigns,
the status of the campaign is checked under a lock and again after the wait, and a done job with
old links runs again with the new links."""

import threading
import time
from collections.abc import Callable
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, func, text

from app.auth.scope import DEMO_SHELTER
from app.shelter_campaigns import drafts
from app.shelter_campaigns import share_kit_contract as contract
from tests.api.login import client_of
from tests.api.share_kit import WEB, jobs, published, retry, set_job, set_status, share_kit, texts
from tests.api.shelter_campaigns import add_photo, create, publish

IN_PROGRESS = {"state": "in_progress", "texts": None, "facts_locale": None}
FAILED = {"state": "failed", "texts": None, "facts_locale": None}
LOGIN = (401, {"detail": "Login required"})
NO_ACCESS = (403, {"detail": "No access to this shelter"})
NOT_PUBLISHED = (409, {"detail": "Only a published campaign has a Share kit"})


@pytest.fixture(autouse=True)
def web_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WEB_URL", WEB)


def answer(response: object) -> tuple[int, object]:
    return response.status_code, response.json()  # type: ignore[attr-defined]


def test_a_member_campaign_of_the_demo_shelter_needs_its_login(
    client: TestClient, engine: Engine
) -> None:
    demo = client_of(client, engine, DEMO_SHELTER)
    campaign = create(demo, DEMO_SHELTER)["id"]
    add_photo(demo, campaign, DEMO_SHELTER)
    assert publish(demo, campaign, 1, DEMO_SHELTER).status_code == 200
    set_status(engine, campaign, "published")
    other = client_of(client, engine, "johor-furry-friends")
    moderator = client_of(client, engine, None)

    for call in (share_kit, retry):
        assert answer(call(client, campaign, DEMO_SHELTER)) == LOGIN
        assert answer(call(other, campaign, DEMO_SHELTER)) == NO_ACCESS
        assert answer(call(moderator, campaign, DEMO_SHELTER)) == NO_ACCESS
    assert jobs(engine) == []
    assert share_kit(demo, campaign, DEMO_SHELTER).json()["state"] == "in_progress"


def test_a_status_change_before_the_start_gives_409_and_no_job(
    client: TestClient, engine: Engine
) -> None:
    """The moderator holds the campaign row and rejects it while the request starts."""
    staff, campaign = published(client, engine)
    with engine.connect() as moderator:
        moderator.execute(
            text("UPDATE campaigns SET status = 'rejected' WHERE slug = :slug"), {"slug": campaign}
        )
        result: list[object] = []
        request = threading.Thread(target=lambda: result.append(share_kit(staff, campaign)))
        request.start()
        time.sleep(0.5)
        moderator.commit()
        request.join()

    assert answer(result[0]) == NOT_PUBLISHED
    assert jobs(engine) == []


def test_a_status_change_during_the_wait_gives_409(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff, campaign = published(client, engine)
    monkeypatch.setattr(drafts, "WAIT_SECONDS", 3.0)

    def moderator_and_worker() -> None:
        time.sleep(0.5)
        set_status(engine, campaign, "rejected")
        set_job(engine, state="succeeded", data={"share_kit": {"texts": texts(campaign)}})

    change = threading.Timer(0, moderator_and_worker)
    change.start()
    response = share_kit(staff, campaign)
    change.join()

    assert answer(response) == NOT_PUBLISHED


def test_a_done_job_with_old_links_runs_again_with_the_new_links(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    [before] = jobs(engine)
    set_job(engine, state="succeeded", attempts=1, data={**before.data, "share_kit": {}})
    monkeypatch.setenv("WEB_URL", "https://new.example")

    assert share_kit(staff, campaign).json() == IN_PROGRESS
    [job] = jobs(engine)
    links = {
        locale: f"https://new.example/{locale}/campaigns/{campaign}" for locale in ("en", "ms")
    }
    assert (job.id, job.state, job.attempts, job.max_attempts) == (before.id, "queued", 1, 4)
    assert job.data == {**before.data, "links": links}


@pytest.mark.parametrize("state", ["queued", "running"])
def test_a_job_in_progress_with_old_links_gets_the_new_links(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch, state: str
) -> None:
    """A worker that ends the old job during the wait cannot give the old links."""
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    set_job(engine, state=state, attempts=1)
    [before] = jobs(engine)
    monkeypatch.setenv("WEB_URL", "https://new.example")

    assert share_kit(staff, campaign).json() == IN_PROGRESS
    [job] = jobs(engine)
    assert (job.id, job.state, job.attempts, job.max_attempts) == (before.id, "queued", 1, 4)
    assert job.data["links"]["en"] == f"https://new.example/en/campaigns/{campaign}"


def test_a_failed_job_with_old_links_waits_for_the_try_again(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    set_job(engine, state="failed", attempts=3)
    monkeypatch.setenv("WEB_URL", "https://new.example")

    assert share_kit(staff, campaign).json() == FAILED
    assert jobs(engine)[0].state == "failed"
    assert retry(staff, campaign).json() == IN_PROGRESS
    [job] = jobs(engine)
    assert (job.state, job.data["links"]["en"]) == (
        "queued",
        f"https://new.example/en/campaigns/{campaign}",
    )


def after_a_lock(engine: Engine, campaign: str, call: Callable[[], Response]) -> Response:
    """The call, while the moderator holds the campaign row for 1.1 seconds."""
    with engine.connect() as moderator:
        lock = "SELECT id FROM campaigns WHERE slug = :slug FOR UPDATE"
        moderator.execute(text(lock), {"slug": campaign})
        result: list[Response] = []
        request = threading.Thread(target=lambda: result.append(call()))
        request.start()
        time.sleep(1.1)
        moderator.commit()
        request.join()
    return result[0]


@pytest.mark.parametrize("again", [False, True])
def test_a_new_job_after_a_wait_for_the_lock_gets_its_full_deadline(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch, again: bool
) -> None:
    staff, campaign = published(client, engine)
    monkeypatch.setattr(contract, "DEADLINE", timedelta(seconds=1))
    call = retry if again else share_kit

    response = after_a_lock(engine, campaign, lambda: call(staff, campaign))
    assert response.json() == IN_PROGRESS
    [job] = jobs(engine)
    assert job.deadline_at - job.run_after == timedelta(seconds=1)


def test_a_read_after_a_wait_for_the_lock_does_not_restart_a_late_job(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    set_job(engine, deadline_at=func.now() + timedelta(seconds=1))
    [before] = jobs(engine)
    monkeypatch.setenv("WEB_URL", "https://new.example")

    response = after_a_lock(engine, campaign, lambda: share_kit(staff, campaign))
    assert response.json() == FAILED
    [job] = jobs(engine)
    assert (job.state, job.deadline_at, job.data) == ("queued", before.deadline_at, before.data)
