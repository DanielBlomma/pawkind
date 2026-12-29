import math

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.auth.routes import router as auth_router
from app.auth.signup import router as signup_router
from app.body_limit import BodyLimit
from app.campaigns.routes import router as campaigns_router
from app.donations.routes import router as donations_router
from app.donors.routes import router as donors_router
from app.events.routes import router as events_router
from app.evidence.routes import router as evidence_router
from app.moderation.reports import router as reports_router
from app.moderation.routes import router as moderation_router
from app.photos.routes import router as photos_router
from app.provenance.routes import router as provenance_router
from app.shelter_campaigns.drafts import router as shelter_drafts_router
from app.shelter_campaigns.routes import router as shelter_campaigns_router
from app.shelter_campaigns.share_kit import router as share_kit_router
from app.shelter_pages.edit import router as shelter_page_router
from app.shelter_pages.public import router as shelter_pages_router
from app.shelter_pages.team import router as shelter_team_router
from app.shelters.routes import router as shelters_router
from app.species.routes import router as species_router
from app.sponsorships.routes import router as sponsorships_router

app = FastAPI(title="PawKind API")
app.add_middleware(BodyLimit)
app.include_router(auth_router)
app.include_router(signup_router)
app.include_router(campaigns_router)
app.include_router(donations_router)
app.include_router(donors_router)
app.include_router(events_router)
app.include_router(evidence_router)
app.include_router(moderation_router)
app.include_router(provenance_router)
app.include_router(reports_router)
app.include_router(shelters_router)
app.include_router(shelter_campaigns_router)
app.include_router(shelter_drafts_router)
app.include_router(share_kit_router)
app.include_router(photos_router)
app.include_router(shelter_pages_router)
app.include_router(shelter_page_router)
app.include_router(shelter_team_router)
app.include_router(species_router)
app.include_router(sponsorships_router)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, error: RequestValidationError) -> JSONResponse:
    """The standard 422 answer. NaN and Infinity in the input become text, because JSON has none.

    On /auth the answer has no input, so that it never shows a password.
    """
    errors = error.errors()
    if request.url.path.startswith("/auth/"):
        errors = [{k: v for k, v in e.items() if k not in ("input", "ctx")} for e in errors]
    finite = {float: lambda value: value if math.isfinite(value) else str(value)}
    detail = jsonable_encoder(errors, custom_encoder=finite)
    return JSONResponse(status_code=422, content={"detail": detail})


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
