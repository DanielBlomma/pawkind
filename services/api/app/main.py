import math

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.campaigns.routes import router as campaigns_router
from app.donations.routes import router as donations_router
from app.shelters.routes import router as shelters_router
from app.sponsorships.routes import router as sponsorships_router

app = FastAPI(title="PawKind API")
app.include_router(campaigns_router)
app.include_router(donations_router)
app.include_router(shelters_router)
app.include_router(sponsorships_router)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, error: RequestValidationError) -> JSONResponse:
    """The standard 422 answer. NaN and Infinity in the input become text, because JSON has none."""
    finite = {float: lambda value: value if math.isfinite(value) else str(value)}
    detail = jsonable_encoder(error.errors(), custom_encoder=finite)
    return JSONResponse(status_code=422, content={"detail": detail})


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
