# Infrastructure

Staging runs on GCP Cloud Run, Cloud SQL and Cloud Storage in `asia-southeast1`.

- `docs/deploy.md`: the one-time setup of the GCP project and the GitHub repo variables.
- `.github/workflows/deploy.yml`: the deploy after each green CI run of a push to `main`.
- `smoke-check.sh`: the smoke check after the deploy. Run it against any running PawKind:
  `./infra/smoke-check.sh WEB_URL API_URL`.
