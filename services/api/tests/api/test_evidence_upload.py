"""B-156 criterion 1 (API): a member adds the evidence file of a draft, with the B-23 checks."""

import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine

from app.photos.clean import MAX_PHOTO_BYTES
from tests.api.evidence import (
    NO_FILE,
    answer,
    own,
    pdf_bytes,
    pdf_text,
    put,
    row,
    send,
    set_status,
)
from tests.api.isolation_photos import files
from tests.api.limits import refused, set_limit
from tests.api.photos import FAKE, image_bytes, png_header
from tests.api.shelter_campaigns import create, member, set_review_status

NOT_AN_IMAGE = (422, {"detail": "Not a valid image"})
NOT_A_PDF = (422, {"detail": "Not a valid PDF, or it needs a password"})
WRONG_TYPE = (415, {"detail": "Wrong file type: use JPEG, PNG or WebP"})
TOO_LARGE = (413, {"detail": "File too large: the maximum is 5 MB"})
NOT_A_DRAFT = (409, {"detail": "Only a draft can get evidence"})
HAS_A_FILE = (409, {"detail": "The campaign has a different evidence file"})
HTML = b"<!doctype html><script>alert(1)</script>"
MARKERS = b"%PDF-1.7\n" + HTML + b"\nstartxref\n0\n%%EOF"
BAD_FILES = {
    "HTML with a PDF name": (HTML, NOT_AN_IMAGE),
    "text with a PDF name": (b"This is not a PDF.", NOT_AN_IMAGE),
    "an empty file": (b"", NOT_AN_IMAGE),
    "HTML with the PDF markers": (MARKERS, NOT_A_PDF),
    "a cut PDF": (pdf_bytes()[:200], NOT_A_PDF),
    "a PDF with no page count": (pdf_text(count=""), NOT_A_PDF),
    "a PDF with a false page count": (pdf_text(count="/Count 2"), NOT_A_PDF),
    "a PDF with no pages": (pdf_text(count="/Count 0").replace(b"[3 0 R]", b"[     ]"), NOT_A_PDF),
    "a PDF with a number as its page": (pdf_text(contents="/Contents 7"), NOT_A_PDF),
    "a PDF with a list of numbers as its page": (pdf_text(contents="/Contents[7]"), NOT_A_PDF),
    "a PDF with a password": (pdf_bytes(user_password="u", algorithm="AES-256"), NOT_A_PDF),
    "HTML before a PDF": (HTML + pdf_bytes(), NOT_AN_IMAGE),
    "a GIF": (image_bytes("GIF", mode="P"), WRONG_TYPE),
    "a cut JPEG": (image_bytes("JPEG")[:200], NOT_AN_IMAGE),
    "a PDF of more than 5 MB": (pdf_bytes() + b"\n" * MAX_PHOTO_BYTES, TOO_LARGE),
    "a PNG of more than 5 MB": (image_bytes("PNG") + b"\x00" * MAX_PHOTO_BYTES, TOO_LARGE),
    "too many pixels": (
        png_header(7000, 7000),
        (413, {"detail": "Image too large: the maximum for PNG is 35 million pixels"}),
    ),
}


@pytest.mark.parametrize(
    ("data", "content_type", "extension"),
    [
        (image_bytes("JPEG"), "image/jpeg", "jpg"),
        (image_bytes("PNG"), "image/png", "png"),
        (image_bytes("WEBP"), "image/webp", "webp"),
        (pdf_bytes(), "application/pdf", "pdf"),
        # The invoice of a clinic often has a lock for changes, and opens with no password.
        (pdf_bytes(user_password="", owner_password="o"), "application/pdf", "pdf"),
    ],
)
def test_each_type_is_kept_as_its_content_says(
    client: TestClient, engine: Engine, data: bytes, content_type: str, extension: str
) -> None:
    """The name and the Content-Type of the request are false, and they have no effect."""
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert answer(staff.get(own(campaign))) == NO_FILE
    assert row(engine, campaign)[2] is None

    response = put(staff, campaign, data, name="page.html", content_type="text/html")

    assert (response.status_code, response.content) == (204, b"")
    assert row(engine, campaign)[:2] == ("vet-estimate.pdf", content_type)
    assert len(files(client)) == 1
    got = staff.get(own(campaign))
    assert (got.status_code, got.headers["content-type"]) == (200, content_type)
    expected = f'attachment; filename="evidence.{extension}"'
    assert got.headers["content-disposition"] == expected
    if content_type == "application/pdf":
        assert got.content == data
    else:
        assert FAKE in data and FAKE not in got.content
        assert Image.open(io.BytesIO(got.content)).size == (32, 24)


@pytest.mark.parametrize("case", sorted(BAD_FILES))
def test_a_bad_file_is_refused_and_a_good_file_can_follow(
    client: TestClient, engine: Engine, case: str
) -> None:
    data, expected = BAD_FILES[case]
    staff = member(client, engine)
    campaign = create(staff)["id"]
    before = row(engine, campaign)
    assert answer(put(staff, campaign, data)) == expected
    assert (row(engine, campaign), files(client)) == (before, [])
    assert put(staff, campaign, pdf_bytes()).status_code == 204


@pytest.mark.parametrize("contents", ["", " null", " 4 0 R", "[4 0 R 4 0 R]", "[]"])
def test_a_pdf_page_can_have_each_correct_content(
    client: TestClient, engine: Engine, contents: str
) -> None:
    staff = member(client, engine)
    data = pdf_text(contents=f"/Contents{contents}" if contents else "")
    assert put(staff, create(staff)["id"], data).status_code == 204


def test_the_limit_of_a_pdf_is_5_mb(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    pdf = pdf_bytes()
    at_the_limit = pdf + b"\n" * (MAX_PHOTO_BYTES - len(pdf))
    assert put(staff, create(staff)["id"], at_the_limit).status_code == 204


@pytest.mark.parametrize("data", [pdf_bytes(), image_bytes("JPEG"), image_bytes("WEBP")])
def test_the_same_file_again_keeps_one_file(
    client: TestClient, engine: Engine, data: bytes
) -> None:
    """A retry after a lost answer."""
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert put(staff, campaign, data).status_code == 204
    before = row(engine, campaign), [p.read_bytes() for p in files(client)]
    assert put(staff, campaign, data).status_code == 204
    assert (row(engine, campaign), [p.read_bytes() for p in files(client)]) == before
    assert len(before[1]) == 1


def test_a_different_file_does_not_replace_the_first(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    first = pdf_bytes()
    assert put(staff, campaign, first).status_code == 204
    for other in (pdf_bytes(300), image_bytes("PNG")):
        assert answer(put(staff, campaign, other)) == HAS_A_FILE
    assert staff.get(own(campaign)).content == first
    assert len(files(client)) == 1


def test_a_sent_campaign_refuses_each_upload(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    with_file, without = create(staff)["id"], create(staff)["id"]
    assert put(staff, with_file, pdf_bytes()).status_code == 204
    for campaign in (with_file, without):
        send(staff, campaign)
        before = row(engine, campaign), files(client)
        for status in ("in_review", "published", "rejected"):
            set_status(engine, campaign, status)
            assert answer(put(staff, campaign, pdf_bytes())) == NOT_A_DRAFT, status
        assert (row(engine, campaign), files(client)) == before


@pytest.mark.parametrize("status", ["waiting_for_review", "rejected"])
def test_only_an_approved_shelter_uploads(client: TestClient, engine: Engine, status: str) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    set_review_status(engine, "selangor-stray-care", status)
    assert put(staff, campaign, pdf_bytes()).status_code == 403
    assert files(client) == []


@pytest.mark.parametrize("name", ["evidence_upload", "evidence_upload_member"])
def test_an_upload_above_the_rate_limit_stores_nothing(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch, name: str
) -> None:
    staff = member(client, engine)
    one, two = create(staff)["id"], create(staff)["id"]
    set_limit(monkeypatch, name, 1, seconds=3600)
    assert put(staff, one, pdf_bytes()).status_code == 204

    def no_check(file: object) -> None:
        raise AssertionError("The API read the file of a refused upload")

    monkeypatch.setattr("app.evidence.routes.checked", no_check)
    assert refused(put(staff, two, pdf_bytes()), longer_than=3500, at_most=3600)
    assert row(engine, two)[2] is None and len(files(client)) == 1


def test_a_seed_campaign_has_no_evidence(client: TestClient, engine: Engine, media: Path) -> None:
    staff = member(client, engine)
    set_status(engine, "bella-leg-surgery", "draft")
    assert answer(staff.get(own("bella-leg-surgery"))) == NO_FILE
    assert answer(put(staff, "bella-leg-surgery", pdf_bytes())) == NO_FILE
    assert not media.exists()
