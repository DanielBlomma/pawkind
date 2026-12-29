# Infrastructure

Staging runs on GCP Cloud Run, Cloud SQL and Cloud Storage in `asia-southeast1`.

- `docs/deploy.md`: the one-time setup of the GCP project and the GitHub repo variables.
- `.github/workflows/deploy.yml`: the deploy after each green CI run of a push to `main`.
- `smoke-check.sh`: the smoke check after the deploy. Run it against any running PawKind:
  `./infra/smoke-check.sh WEB_URL API_URL`. It checks the health of the API, the browse page with its
  files, and the other main pages ([docs/deploy.md](../docs/deploy.md) has the list). It only reads
  pages. When a check fails, the last line gives the address and the missing part.
