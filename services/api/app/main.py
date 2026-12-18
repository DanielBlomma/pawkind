from fastapi import FastAPI

from app.campaigns.routes import router as campaigns_router

app = FastAPI(title="PawKind API")
app.include_router(campaigns_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
