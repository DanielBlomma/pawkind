# B-86: the image to run the ml notebooks. Notebook 04 uploads the adoption model with gcloud and curl
# when GCP_UPLOAD_KEY is set (docs/deploy.md, step 12d). Build and run it from the repo root:
#   docker build -t pawkind-ml ml
#   docker run --rm -v "$PWD":/w -w /w/ml/notebooks -e KAGGLE_API_TOKEN -e GCP_UPLOAD_KEY pawkind-ml \
#     uv run --locked --project .. jupyter nbconvert --to notebook --execute 04-adoption.ipynb --output-dir output \
#     --ExecutePreprocessor.timeout=7200
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.13.16 /uv /usr/local/bin/uv
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl git gnupg ca-certificates \
  && curl -fsSL https://packages.cloud.google.com/apt/doc/apt-key.gpg \
    | gpg --dearmor -o /usr/share/keyrings/cloud.google.gpg \
  && echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" \
    > /etc/apt/sources.list.d/google-cloud-sdk.list \
  && apt-get update && apt-get install -y --no-install-recommends google-cloud-cli \
  && rm -rf /var/lib/apt/lists/*
