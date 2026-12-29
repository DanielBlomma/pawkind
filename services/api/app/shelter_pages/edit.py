"""The page of a shelter for its members (B-75): read the page, and change the about text and the
shelter photo. See docs/authz.md.

Only a logged-in member of the shelter reads the page with each team person, in each status,
with no open demo read: a person without consent is not public. Only a member of an approved
shelter changes it (Writer). The place is PUT /shelters/{shelter_id}/place (B-66).
"""

from fastapi import APIRouter, Request, Response, UploadFile

from app import rate_limit
from app.auth.scope import ShelterScope
from app.photos.clean import ONE_UPLOAD, cleaned
from app.photos.routes import ERRORS, StorageDep, file_of
from app.photos.routes import Member as Reader
from app.shelter_campaigns.routes import READ, WRITE, Responses, SessionDep, Writer
from app.shelter_pages import queries, translations
from app.shelter_pages.pages import page_of, replace_photo
from app.shelter_pages.schemas import AboutIn, AboutOut, PhotoOut, ShelterPage

router = APIRouter(prefix="/shelters/{shelter_id}/page", tags=["shelter pages"])
CHANGE: Responses = {
    401: WRITE[401],
    403: WRITE[403],
    422: {"description": "The text is not valid."},
}
PHOTO: Responses = {key: value for key, value in ERRORS.items() if key not in (404, 409)}


@router.get("", responses=READ)
def own_page(shelter: Reader, session: SessionDep) -> ShelterPage:
    """The page of the shelter with each team person and the consent of each."""
    return page_of(session, queries.by_slug(session, shelter), public=False)


@router.get("/photos/{photo_id}", response_class=Response, responses=READ)
def own_photo(shelter: Reader, photo_id: str, session: SessionDep, storage: StorageDep) -> Response:
    """A stored photo of the page, also of a person without consent. Else 404."""
    found = queries.by_slug(session, shelter)
    photo = queries.page_photo(session, found, photo_id, consent_only=False)
    return file_of(storage, photo, "private, no-store")


@router.put("/about", responses=CHANGE)
def set_about(
    shelter: ShelterScope, writer: Writer, body: AboutIn, session: SessionDep
) -> AboutOut:
    """Set the about text, at most 1,000 characters. An empty text removes it. A changed text starts
    its translation (B-148). The text keeps its language: the page language applies only to a text
    without one, the same as a campaign edit (B-66). The lock of the shelter row keeps the text,
    its language and its job together when two saves come at the same time.
    """
    found = queries.by_slug(session, shelter, lock=True)
    job = None
    if body.about != (found.about or ""):
        locale = (found.about_locale or body.locale) if body.about else None
        if locale is not None:
            job = translations.start(session, found.id, None, locale, {"about": body.about})
        found.about, found.about_translation, found.about_job = body.about or None, None, job
        found.about_locale = locale
    result = AboutOut(about=found.about, about_locale=found.about_locale)
    session.commit()
    translations.wait_for(session, job)
    return result


@router.put("/photo", responses=PHOTO)
def set_photo(
    shelter: ShelterScope,
    writer: Writer,
    file: UploadFile,
    session: SessionDep,
    storage: StorageDep,
    request: Request,
) -> PhotoOut:
    """Upload the shelter photo (JPEG, PNG or WebP). It replaces the photo of before."""
    rate_limit.check(session, request, "photo_upload", member=writer.email)
    with ONE_UPLOAD:
        found = queries.by_slug(session, shelter, lock=True)
        new = cleaned(file.file)
    return replace_photo(
        session,
        storage,
        found,
        None,
        new,
        lambda p: PhotoOut(id=str(p.id), content_type=p.content_type),
    )
