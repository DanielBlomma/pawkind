"""Helpers of the Share kit tests (B-139). No worker runs in the API tests: a test sets the job."""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, select, update
from sqlalchemy.orm import Session

from app.db.models import Campaign, WorkflowRun
from app.shelter_campaigns.share_kit_contract import KIND
from tests.api.shelter_campaigns import SHELTER, add_photo, create, member, path, publish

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
    add_photo(staff, campaign)
    assert publish(staff, campaign, 1).status_code == 200
    set_status(engine, campaign, "published")
    return staff, campaign


def set_status(engine: Engine, campaign: str, status: str) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(Campaign).where(Campaign.slug == campaign).values(status=status))


def jobs(engine: Engine) -> list[WorkflowRun]:
    """The Share kit jobs. A send also adds a translation job (B-66)."""
    with Session(engine) as session:
        return list(session.scalars(select(WorkflowRun).where(WorkflowRun.kind == KIND)))


def set_job(engine: Engine, **values: Any) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(WorkflowRun).where(WorkflowRun.kind == KIND).values(**values))


def texts(slug: str, name: str = "Milo") -> list[dict[str, Any]]:
    """6 texts as the workflow keeps them, with its extra fields."""
    return [
        {
            "network": network,
            "locale": locale,
            "text": f"{name} {network} {locale}",
            "parts": [{"kind": "text", "text": f"{name} {network} {locale}"}],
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
    keys = ("network", "locale", "text", "parts", "link")
    return [{key: text[key] for key in keys} for text in texts(slug, name)]


def ready(slug: str) -> dict[str, Any]:
    """The answer of a ready Share kit: the texts and the language of the facts (en)."""
    return {"state": "ready", "texts": shown(slug), "facts_locale": "en"}
