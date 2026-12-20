# The production image of the API. Build it from services/api:
#   docker build -t pawkind-api services/api
# Run time settings: DATABASE_URL and PORT (Cloud Run gives it; default 8080). Optional:
# ADOPTION_MANIFEST_PATH and ADOPTION_MODEL_PATH (ml/models/README.md). The image has no model.
# Migrations and demo fixtures: run ./migrate-and-seed.sh in the image (README, "Container images").

FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.13.16 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy PYTHONUNBUFFERED=1 PORT=8080
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
# Fixed modes: the app user can read the code and run the script, whatever the umask of the host was.
COPY --chmod=755 . .
ENV PATH=/app/.venv/bin:$PATH
RUN useradd --system --uid 10001 api
USER api
EXPOSE 8080
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port \"$PORT\""]
