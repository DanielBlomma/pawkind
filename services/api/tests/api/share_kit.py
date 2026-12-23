"""Helpers of the Share kit tests (B-139). No worker runs in the API tests: a test sets the job."""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, select, update
from sqlalchemy.orm import Session

from app.db.models import Campaign, WorkflowRun
from tests.api.shelter_campaigns import SHELTER, create, member, path, publish

WEB = "https://web.example"
NETWORKS = ("facebook", "instagram", "tiktok")


def share_kit(client: TestClient, campaign: str, shelter: str = SHELTER) -> Response:
    return client.get(path(campaign, shelter, "/share-kit"))


def retry(client: TestClient, campaign: str, shelter: str = SHELTER) -> Response:
    return client.get(path(campaign, shelter, "/share-kit"), params={"retry": "true"})


def published(client: TestClient, engine: Engine) -> tuple[TestClient, str]:
    """A member and a campaign of its shelter that the moderator published."""
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert publish(staff, campaign, 1).status_code == 200
    set_status(engine, campaign, "published")
    return staff, campaign


def set_status(engine: Engine, campaign: str, status: str) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(Campaign).where(Campaign.slug == campaign).values(status=status))


def jobs(engine: Engine) -> list[WorkflowRun]:
    with Session(engine) as session:
        return list(session.scalars(select(WorkflowRun)))


def set_job(engine: Engine, **values: Any) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(WorkflowRun).values(**values))


def texts(slug: str, name: str = "Milo") -> list[dict[str, Any]]:
    """6 texts as the workflow keeps them, with its extra fields."""
    return [
        {
            "network": network,
            "locale": locale,
            "text": f"{name} {network} {locale}",
            "link": f"{WEB}/{locale}/campaigns/{slug}?src={network}",
            "template": "standard",
            "source": "template",
            "fallback": "unavailable",
        }
        for locale in ("en", "ms")
        for network in NETWORKS
    ]


def shown(slug: str, name: str = "Milo") -> list[dict[str, Any]]:
    """The texts as the API gives them: network, locale, text and link."""
    keys = ("network", "locale", "text", "link")
    return [{key: text[key] for key in keys} for text in texts(slug, name)]


# The care need of the campaign of create(), in the language of the shelter.
CARE_NEED = {"text": "an eye operation", "locale": "en"}


def ready(slug: str, care_need: dict[str, str] = CARE_NEED) -> dict[str, Any]:
    """The answer of a ready Share kit: the texts and the care need with its language."""
    return {"state": "ready", "texts": shown(slug), "care_need": care_need}
