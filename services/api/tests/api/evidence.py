"""Helpers of the evidence file tests (B-156): generated PDF files, and the API calls."""

import io
from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from pypdf import PdfWriter
from sqlalchemy import Engine, select, update
from sqlalchemy.orm import Session

from app.db.models import Campaign, Evidence
from app.photos.storage import get_storage
from tests.api.shelter_campaigns import SHELTER, add_photo, path, publish

NO_FILE = (404, {"detail": "Evidence file not found"})


def pdf_bytes(width: int = 200, **encryption: Any) -> bytes:
    """A generated PDF with one empty page. A different width makes a different file."""
    writer = PdfWriter()
    writer.add_blank_page(width, 200)
    if encryption:
        writer.encrypt(**encryption)
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def pdf_text(count: str = "/Count 1", contents: str = "") -> bytes:
    """A PDF with one page as text, with these entries in its page list and in its page."""
    objects = [
        "<</Type/Catalog/Pages 2 0 R>>",
        f"<</Type/Pages/Kids[3 0 R]{count}>>",
        f"<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]{contents}>>",
        "<</Length 0>>\nstream\n\nendstream",
    ]
    out, offsets = "%PDF-1.4\n", []
    for number, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n{body}\nendobj\n"
    table = "".join(f"{offset:010} 00000 n \n" for offset in offsets)
    end = f"trailer\n<</Root 1 0 R/Size 5>>\nstartxref\n{len(out)}\n%%EOF"
    return f"{out}xref\n0 5\n0000000000 65535 f \n{table}{end}".encode()


def own(campaign: str, shelter: str = SHELTER) -> str:
    return path(campaign, shelter, "/evidence")


def moderation(campaign: str) -> str:
    return f"/moderation/campaigns/{campaign}/evidence"


def put(
    client: TestClient,
    campaign: str,
    data: bytes,
    shelter: str = SHELTER,
    name: str = "vet-estimate.pdf",
    content_type: str = "application/pdf",
) -> Response:
    return client.put(own(campaign, shelter), files={"file": (name, data, content_type)})


def answer(response: Response) -> tuple[int, object]:
    return response.status_code, response.json()


def send(client: TestClient, campaign: str, shelter: str = SHELTER) -> None:
    """Send the draft to the review of the moderator."""
    add_photo(client, campaign, shelter)
    assert publish(client, campaign, 1, shelter).status_code == 200


def set_status(engine: Engine, campaign: str, status: str) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(Campaign).where(Campaign.slug == campaign).values(status=status))


def row(engine: Engine, campaign: str) -> tuple[str, str, str | None]:
    """The name, the type and the storage key of the one evidence row of the campaign."""
    query = (
        select(Evidence.uri, Evidence.content_type, Evidence.storage_key)
        .join(Campaign, Evidence.campaign_id == Campaign.id)
        .where(Campaign.slug == campaign)
    )
    with Session(engine) as session:
        name, content_type, storage_key = session.execute(query).one()
        return name, content_type, storage_key


def stored_file(engine: Engine, client: TestClient, campaign: str) -> None:
    """An evidence row with a stored PDF for a seed campaign, which has none."""
    storage = client.app.dependency_overrides[get_storage]()  # type: ignore[attr-defined]
    storage.save("evidence-of-the-test", pdf_bytes(), "application/pdf")
    with Session(engine) as session, session.begin():
        found = session.scalars(select(Campaign).where(Campaign.slug == campaign)).one()
        session.add(
            Evidence(
                shelter_id=found.shelter_id,
                campaign_id=found.id,
                uri="vet-estimate.pdf",
                content_type="application/pdf",
                storage_key="evidence-of-the-test",
            )
        )
