# Infrastructure

Staging runs on GCP Cloud Run, Cloud SQL and Cloud Storage in `asia-southeast1`.

- `docs/deploy.md`: the one-time setup of the GCP project and the GitHub repo variables.
- `.github/workflows/deploy.yml`: the deploy after each green CI run of a push to `main`.
- `smoke-check.sh`: the smoke check after the deploy. Run it against any running PawKind:
  `./infra/smoke-check.sh WEB_URL API_URL`. It checks the health of the API, the browse page with its
  files, and the other main pages ([docs/deploy.md](../docs/deploy.md) has the list). It only reads
  pages. When a check fails, the last line gives the address and the missing part.
- `record-visit.py`: records one visit to Discover of a running PawKind, for example the first visit after a pause:
  `python3 -I infra/record-visit.py WEB_URL/en --save visit-1.html`. Use `/ms` for the Malay page. It sends exactly
  one GET, and it does not try again. It prints one line of JSON: the UTC time, the address, the HTTP status, the
  duration in seconds, the number of campaigns and shelters, the load errors that a visitor sees, and the cause of a
  failed request. `--save` keeps the HTML in a new file, and `file_error` tells why it could not. The exit status is 0
  only when the page shows campaigns and shelters and no load error, and the file is correct. `python3 -I tests/deploy/record-visit-test.py` tests it with a local server.
  Run the two commands from the repo root.
- `monitoring.sh`: the e-mail alarms of the live demo and of the budget. Daniel runs it one time with his
  own Google login: `bash infra/monitoring.sh setup`. The commands `drill` and `drill-stop` make and remove a safe
  test alarm, and `remove` deletes all the parts ([docs/deploy.md](../docs/deploy.md), step 14).
  `python3 -I tests/deploy/monitoring-test.py` tests it with a fake `gcloud`.
- `rate-limit-check.sh`: shows if the API counts each user of the web app apart (`docs/abuse-controls.md`,
  "The check of the two addresses"): `bash infra/rate-limit-check.sh --exclusive WEB_URL API_URL`.
