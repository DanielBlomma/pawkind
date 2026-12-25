# The production image of the API and of the AI draft worker of services/workflows (B-81).
# Build it from the repo root:
#   docker build --build-context workflows=services/workflows -t pawkind-api services/api
# Run time settings: DATABASE_URL and PORT (Cloud Run gives it; default 8080). The worker uses the
# same database. It calls the model only when its model key is set. Optional:
# ADOPTION_MANIFEST_PATH and ADOPTION_MODEL_PATH, and SPECIES_MANIFEST_PATH, SPECIES_MANIFEST_SHA256,
# SPECIES_MODEL_PATH and SPECIES_ONNX_PATH (ml/models/README.md). The image has no model.
# Migrations and demo fixtures: run ./migrate-and-seed.sh in the image (README, "Container images").

FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.13.16 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy PYTHONUNBUFFERED=1 PORT=8080
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
# The worker has its own dependencies (services/workflows/uv.lock) in /app/workflows/.venv.
WORKDIR /app/workflows
COPY --from=workflows pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
COPY --chmod=755 --from=workflows workflows ./workflows
WORKDIR /app
# Fixed modes: the app user can read the code and run the script, whatever the umask of the host was.
COPY --chmod=755 . .
ENV PATH=/app/.venv/bin:$PATH
RUN useradd --system --uid 10001 api
# B-166: glibc gives each memory block above 128 KB back at once. Without a fixed value, the API keeps
# approximately 400 MB after the upload of a large photo, and Cloud Run can stop it.
ENV MALLOC_MMAP_THRESHOLD_=131072
USER api
EXPOSE 8080
CMD ["./start.sh"]
