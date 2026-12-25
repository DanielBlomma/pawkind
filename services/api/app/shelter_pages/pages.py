"""The shelter page and its parts in the shape of the response models, and the photo upload."""

from collections.abc import Callable
from typing import BinaryIO

from sqlalchemy.orm import Session

from app.campaigns.queries import card_fields
from app.campaigns.schemas import CampaignCard
from app.db.models import MediaAsset, Shelter, TeamMember
from app.photos.clean import cleaned
from app.photos.storage import Storage
from app.shelter_pages import queries
from app.shelter_pages.schemas import PersonOut, PersonTranslation, ShelterPage


def photo_base(shelter: Shelter, public: bool) -> str:
    """The path of the stored photos: public only for a consented person, else for a member."""
    if public:
        return f"/shelter-pages/{shelter.slug}/photos"
    return f"/shelters/{shelter.slug}/page/photos"


def photo_path(base: str, photo: MediaAsset | None) -> str | None:
    """A demo photo is a file of the web (apps/web/public), the same as the animal image."""
    if photo is None:
        return None
    return photo.uri if photo.is_demo else f"{base}/{photo.id}"


def person_out(person: TeamMember, base: str, photo: MediaAsset | None) -> PersonOut:
    return PersonOut(
        id=str(person.id),
        name=person.name,
        role=person.role,
        text=person.text,
        photo=photo_path(base, photo),
        consent=person.consent,
        demo=person.is_demo,
        locale=person.locale,
        translation=None if person.translation is None else PersonTranslation(**person.translation),
    )


def page_of(session: Session, shelter: Shelter, public: bool) -> ShelterPage:
    """The page. The public page has only the persons with consent and the public photo paths."""
    base = photo_base(shelter, public)
    found = queries.photos(session, shelter)
    team = [
        person_out(person, base, found.get(person.id))
        for person in queries.team(session, shelter, consent_only=public)
    ]
    campaigns = [
        CampaignCard.model_validate(card_fields(row))
        for row in queries.campaign_cards(session, shelter)
    ]
    return ShelterPage(
        id=shelter.slug,
        name=shelter.name,
        place=shelter.location,
        photo=photo_path(base, found.get(None)),
        about=shelter.about,
        about_locale=shelter.about_locale,
        about_translation=shelter.about_translation,
        team=team,
        campaigns=campaigns,
    )


def replace_photo[Answer](
    session: Session,
    storage: Storage,
    shelter: Shelter,
    person: TeamMember | None,
    file: BinaryIO,
    answer: Callable[[MediaAsset], Answer],
) -> Answer:
    """Store a new photo of the shelter (person None) or of the person, and delete the older ones.

    The checks and the storage are the same as for a campaign photo (B-23). The caller counts the
    rate limit first, because the count commits. Then it locks the shelter row until the commit
    here, so two uploads do not both stay. A demo photo has no file: its uri is a file of the web.
    The answer is made before the commit, while the lock holds, because another request can change
    the rows after the commit.
    """
    data, content_type, extension = cleaned(file)
    older = queries.photos_of(session, shelter, person)
    keys = [old.uri for old in older if not old.is_demo]
    photo = queries.add_photo(session, shelter, person, content_type, extension)
    for old in older:
        session.delete(old)
    storage.save(photo.uri, data, content_type)
    result = answer(photo)
    session.commit()
    for key in keys:
        storage.delete(key)
    return result
