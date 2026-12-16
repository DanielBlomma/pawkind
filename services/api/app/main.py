from fastapi import FastAPI

app = FastAPI(title="PawKind API")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
