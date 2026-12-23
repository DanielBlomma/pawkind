"""The team on the page of a shelter (B-75): add, change and remove a person, and the photo of a
person. Only a member of an approved shelter (Writer). A person of another shelter gives 404.
The page shows a person only with consent, which the member sets when the person agrees.
"""

from fastapi import APIRouter, HTTPException, Request, UploadFile

from app import rate_limit
from app.auth.scope import ShelterScope
from app.db.models import Shelter, TeamMember
from app.photos.routes import ERRORS, StorageDep
from app.shelter_campaigns.routes import WRITE, Responses, SessionDep, Writer
from app.shelter_pages import queries
from app.shelter_pages.pages import person_out, photo_base, replace_photo
from app.shelter_pages.schemas import PersonIn, PersonOut

router = APIRouter(prefix="/shelters/{shelter_id}/page/team", tags=["shelter pages"])
NOT_FOUND = {"model": WRITE[404]["model"], "description": "The shelter has no such person."}
ADD: Responses = {401: WRITE[401], 403: WRITE[403], 422: {"description": "Not valid."}}
CHANGE: Responses = {**ADD, 404: NOT_FOUND}
PHOTO: Responses = {**{k: v for k, v in ERRORS.items() if k != 409}, 404: NOT_FOUND}


def person_found(session: SessionDep, shelter: Shelter, person_id: str) -> TeamMember:
    person = queries.person_of(session, shelter, person_id)
    if person is None:
        raise HTTPException(status_code=404, detail="Person not found")
    return person


def out(session: SessionDep, shelter: Shelter, person: TeamMember) -> PersonOut:
    photo = queries.newest(queries.photos_of(session, shelter, person))
    return person_out(person, photo_base(shelter, public=False), photo)


@router.post("", status_code=201, responses=ADD)
def add_person(
    shelter: ShelterScope, writer: Writer, body: PersonIn, session: SessionDep
) -> PersonOut:
    """Add a person at the end of the team."""
    found = queries.by_slug(session, shelter)
    person = TeamMember(shelter_id=found.id, **body.model_dump())
    session.add(person)
    session.flush()
    result = out(session, found, person)
    session.commit()
    return result


@router.put("/{person_id}", responses=CHANGE)
def change_person(
    shelter: ShelterScope, writer: Writer, person_id: str, body: PersonIn, session: SessionDep
) -> PersonOut:
    """Change the name, the role, the text and the consent of a person."""
    found = queries.by_slug(session, shelter)
    person = person_found(session, found, person_id)
    person.name, person.role, person.text = body.name, body.role, body.text
    person.consent = body.consent
    session.flush()
    result = out(session, found, person)
    session.commit()
    return result


@router.delete("/{person_id}", status_code=204, responses=CHANGE)
def remove_person(
    shelter: ShelterScope, writer: Writer, person_id: str, session: SessionDep, storage: StorageDep
) -> None:
    """Remove a person and the photos of the person: the records, then the files. The shelter
    lock is the same as for an upload, so a photo upload of the person does not leave a file.
    """
    found = queries.by_slug(session, shelter, lock=True)
    person = person_found(session, found, person_id)
    keys = [p.uri for p in queries.photos_of(session, found, person) if not p.is_demo]
    session.delete(person)  # The database deletes the photo records (ON DELETE CASCADE).
    session.commit()
    for key in keys:
        storage.delete(key)


@router.put("/{person_id}/photo", responses=PHOTO)
def set_person_photo(
    shelter: ShelterScope,
    writer: Writer,
    person_id: str,
    file: UploadFile,
    session: SessionDep,
    storage: StorageDep,
    request: Request,
) -> PersonOut:
    """Upload the photo of a person (JPEG, PNG or WebP). It replaces the photo of before."""
    rate_limit.check(session, request, "photo_upload", member=writer.email)
    found = queries.by_slug(session, shelter, lock=True)
    person = person_found(session, found, person_id)
    base = photo_base(found, public=False)
    return replace_photo(
        session, storage, found, person, file.file, lambda p: person_out(person, base, p)
    )
