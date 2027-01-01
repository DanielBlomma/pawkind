# Security review

## OWASP API Security Top 10 (2023) review (B-36)

Date: 2026-12-22. Scope: `services/api`, `services/workflows` and the server calls of `apps/web` (the server
actions in `apps/web/lib` and `apps/web/app/api/events/route.ts`). The review checks each of the ten risks of the
[OWASP API Security Top 10 (2023)](https://owasp.org/API-Security/editions/2023/en/0x11-t10/).

- Severities: critical, high, medium, low.
- Statuses: fixed (a commit fixed it), open (a fix must come), accepted (the risk stays, with the reason).
- The review found no critical finding. Thus this task has no fix of a critical finding.
- The tests in this section are in `services/api/tests/api/` and `services/workflows/tests/`, when the path is
  not given.

### Findings

| Id | OWASP risk | Description | Severity | Status | Fix or reason (commit or test) |
| --- | --- | --- | --- | --- | --- |
| SR-01 | API4 Unrestricted Resource Consumption | No check on staging proves that the API counts each user of the web app apart. If it counts them as one client, one person can use up the login, sign-up, donation, sponsorship and report limits of all web users, for example with failed logins. | high | open | Not proven on staging (2026-12-30). The code is ready (B-33 T1, `f7d06e6`, `test_rate_limit_address.py`), and Daniel did step 13 of `docs/deploy.md` (`WEB_SERVER_PROOF`) on 2026-12-22. On a local stack, `infra/rate-limit-check.sh` gives PASS with the shared value and FAIL when the API does not have it (`tests/deploy/rate-limit-stack.sh`). The check did not run on staging, because it needs a second internet connection and no person could help at that time. To close this finding, run the check on staging (`docs/abuse-controls.md`, "The check of the two addresses"). |
| SR-02 | API4 Unrestricted Resource Consumption | `POST /sponsorships` had no rate limit. Each request with a new `Idempotency-Key` added one record with up to 50 campaigns. | medium | fixed | The limit `sponsorship` (30 per address in each hour) in `app/rate_limit.py` (`605a38c`). A refused request records nothing, and another client still gets 201 (`test_rate_limit_sponsorship.py`). The web server sends the client address, and a 429 shows the too-many alert and no confirmation (`dd07486`, `tests/rate-limit/sent.test.ts`, `tests/rate-limit/sponsor.test.tsx`). |
| SR-03 | API4 Unrestricted Resource Consumption | `POST /events` had no rate limit, so each request could add one visit event. When the bot model is available, each read of the moderator queue read and scored all stored visit events, with no row limit (`app/bot/sessions.py`). | medium | fixed | The limit `event` (600 per address in each hour) in `app/rate_limit.py` (`4164fe5`). A refused event stores nothing, and another client still gets its events stored (`test_rate_limit_event.py`). The web route sends the client address and still gives 204 (`f0c2d08`, `apps/web/tests/visit/route-client.test.ts`). The bot check reads only the newest 10,000 events, with `LIMIT` in the SQL (`bc7917d`, `test_bot_queue_limit.py`). |
| SR-04 | API2 Broken Authentication | The per-email login limit (10 in 15 minutes) lets a person block the login of a known email for 15 minutes. | low | accepted | It is the trade-off against many password tries for one account (`docs/abuse-controls.md`, `test_rate_limit_login.py`). |
| SR-05 | API2 Broken Authentication | `POST /auth/signup` gives 409 for an email that has an account, so a person can find which emails have an account. | low | accepted | A clear message helps a shelter (#2215). The sign-up limit (10 in 1 hour per address) slows a search (`test_rate_limit_signup.py`). The login gives the same 401 for a wrong email and a wrong password (`test_login.py`). |
| SR-06 | API8 Security Misconfiguration | The API accepts the header `X-Visit-IP` from each client, and the web app takes the first `X-Forwarded-For` entry, which the browser can write. Thus a client can change the IP hash of its visit events. The risk applies only when `EVENT_IP_SALT` is set: without the salt, the API keeps no IP hash, and the deploy does not set the salt now. | low | accepted | The visit events only give flags to the moderator. A flag never blocks or changes a donation (#2731, `test_bot_no_block.py`). |
| SR-07 | API8 Security Misconfiguration | `/docs`, `/redoc` and `/openapi.json` of the API are public on staging. | low | accepted | The repo is public (#2311), so the schema is not a secret. Each endpoint checks the access itself. |
| SR-08 | API9 Improper Inventory Management | The web app does not use `POST /shelters/{shelter_id}/publish` now (the editor uses `POST /shelters/{shelter_id}/campaigns/{campaign_id}/publish`). | low | accepted | The endpoint changes no data. `docs/authz.md` lists it, and the tests check its access (`test_publish.py`, `tests/e2e/specs/b62t/k4.spec.ts`). |
| SR-09 | API6 Unrestricted Access to Sensitive Business Flows | Within the limits, a script from many addresses can add false progress with simulated donations. The bot flags see only the donations with a visit event, so they find only a part of this abuse. | low | accepted | All money is simulated (#2107). The donation limit slows new donations (`f7d06e6`, `test_rate_limit_donation.py`). The `Idempotency-Key` stops a second record of a repeated request (`test_donation_once.py`). The moderator sees the flagged sessions. |
| SR-10 | API10 Unsafe Consumption of APIs | The model client of the AI draft (`services/workflows/workflows/drafts/openai.py`) followed an HTTP redirect of the model provider, because aiohttp follows redirects by default. | low | fixed | B-89 replaced the client with `drafts/gemini.py`. It sends the request with `allow_redirects=False`, and a redirect gives the template draft (`test_gemini_client.py`, `test_b28t_k2_fallback.py`). The reply check stays (`test_draft_validator.py`). |
| SR-11 | API4 Unrestricted Resource Consumption | The photo upload of B-23 (`POST /shelters/{shelter_id}/campaigns/{campaign_id}/photos`) had no rate limit. A member of an approved shelter could upload without a stop, and each upload decodes an image of up to 40 million pixels. | low | fixed | The limits `photo_upload` (60 per address) and `photo_upload_member` (20 per member) in each hour (`1d7a62c`). The API counts before it reads the image, so a refused upload decodes nothing and stores nothing (`test_rate_limit_photo.py`, `test_rate_limit_photo_work.py`). |
| SR-12 | API4 Unrestricted Resource Consumption | One campaign had no maximum number of photos. The rate limit stops the growth in each hour, but over many hours a member of an approved shelter could add many files to the bucket. | low | fixed | One campaign has at most 10 photos (`MAX_CAMPAIGN_PHOTOS` in `app/photos/queries.py`, `39dc50e7`). At the maximum, the upload gets 409 `Too many photos` before the API reads the image, and the API stores no file and no record. A delete makes space again (`test_photo_limit.py`). A lock of the campaign row stops two uploads for the last place (`test_photo_limit_race.py`). |

### Risks with no finding

| OWASP risk | Reason (test or commit) |
| --- | --- |
| API1 Broken Object Level Authorization | Each private shelter route uses the shared dependency `ShelterScope`. Each query uses the authorized shelter, or a record of an earlier query that the shelter scoped. Another shelter gets 403 or 404 (`test_tenant_isolation.py`, `test_b19t_isolation.py`, `test_shelter_donations_tenant.py`, `test_signup_isolation.py`, `test_provenance_private.py`). The demo shelter is open for GET and HEAD only (`test_shelter_scope.py`). A photo of a campaign is for the members of its shelter only, and the public photo path gives only a photo of a published campaign (`isolation_photos.py`, `test_photo_access.py`). |
| API3 Broken Object Property Level Authorization | Each JSON request body is a `Strict` model (`extra="forbid"`), so a client cannot set the status, the shelter or another field that the body does not have (`test_contract.py`, `test_b33_malicious_*.py`). The answers have only the fields of their response models. The photo upload has only one file field: the server selects the campaign of the path and makes the storage key. The API encodes each uploaded photo again, so that no EXIF or GPS data stays (`test_photo_metadata.py`). The account answer never has the password or the session token, and a 422 of `/auth` does not show the input (`test_auth_logs.py`). |
| API5 Broken Function Level Authorization | Each `/moderation` endpoint uses `ModeratorOnly` (`test_moderation_access.py`, `test_reject_only_by_moderator.py`). Each write of the shelter editor needs a member of an approved shelter (`Writer`, `test_shelter_campaign_login.py`, `test_shelter_campaign_publish.py`). |
| API7 Server Side Request Forgery | The API and the worker never request a URL from the input. The worker calls one fixed URL of the model provider. The web app calls only `API_URL`, with each id in the path encoded by `encodeURIComponent`. |

### Controls that the findings use

The B-33 rate limits (`f7d06e6`, `9dde6db`), the malicious input tests (`b45d556`), the dependency audit and the secret scan (B-36 T5, `4448d29`) and the backup, restore and rollback check (B-36 T6, `dd33cb6`) are the controls of API2, API4, API6, API8, API9 and API10. The worker accepts only one known template id from the model (`test_draft_validator.py`, `test_draft_injection.py`). The model files load as JSON only after a SHA-256 check (`test_adoption_model.py`, `test_bot_model.py`).

## Release checks

The CI runs two security jobs on each pull request and on each push to `main`. A red job stops the merge
(README, "Branch protection"). You can run the same commands on your computer, from the repo root. They need
Docker, bash and python3.

### Dependency audit (job `audit`)

```sh
bash tests/ci/dependency-audit.sh
```

- The script runs osv-scanner v2.8.1 on the lock files `services/api/uv.lock`, `services/workflows/uv.lock`,
  `ml/uv.lock` and `pnpm-lock.yaml` (the npm packages of `apps/web` and the other workspace packages). The
  development packages are included.
- Each finding is one line: `finding` or `CRITICAL`, the lock file, the package, the version, the advisory ids,
  the CVSS score (`score=`), the advisory label (`label=`) and the versions that fix it (`fix=`). The last line
  gives the count of findings and of critical findings.
- A finding is critical when its score is 9.0 or more, or when its label is `CRITICAL`.
- The job fails (exit 1) only on a critical finding. Findings of a lower severity show in the log, but the job
  stays green. The job also fails when osv-scanner cannot do the scan.
- Fix a critical finding: update the package to a version in `fix=` (`uv lock --upgrade-package NAME` in the
  folder of the uv project, or `pnpm update NAME`). Then run the script again.

### Secret scan (job `secrets`)

```sh
bash tests/ci/secret-scan.sh
```

- Run it from the root folder of a full, stand-alone clone. The script runs gitleaks v8.30.1 with the rules in
  `tests/deploy/gitleaks.toml`.
- The script fails (exit 1) in a shallow clone and in a linked worktree (`git worktree add`), because gitleaks cannot
  read the full git history there. The log shows one of these lines, and scan 2 still runs:
  - `FAIL the git clone is shallow: the check cannot check the full git history`
  - `FAIL gitleaks cannot read the git history: git gave a fatal error`
- The script also fails when git cannot tell it if the clone is shallow, or when gitleaks does not complete scan 1.
  The log shows `FAIL gitleaks did not complete the scan of the commits of HEAD`.
- To run the script for the last commit of a linked worktree, make a stand-alone clone below its root folder. Run
  these commands from the root folder of the worktree:

  ```sh
  (
    clone=$(mktemp -d "$PWD/.secret-scan-clone.XXXXXX") || exit 1
    trap 'rm -rf "$clone"' EXIT
    git clone "file://$PWD" "$clone" && cd "$clone" && bash tests/ci/secret-scan.sh
  )
  ```
- Scan 1: each commit of `HEAD`, also the changes that a merge commit adds. On a pull request, `HEAD` is the merge
  commit, thus the scan includes each commit of the pull request.
- Scan 2: the files that git tracks.
- Only the rules file can allow a value. The two scans ignore the allow comments of gitleaks in the files. The
  script fails before the scans when the repo has a `.gitleaksignore` file in its root folder.
- A git attribute cannot hide a file from scan 1: it reads the changes of each file as text.
- The job first runs `bash tests/ci/secret-scan.test.sh`. This test scans temporary git repos with false keys, which
  it makes at run time.
- The job fails (exit 1) when a scan finds a secret or does not complete. The log shows only `ok` or `FAIL` for each
  scan, because a finding can show a secret also in a file name, and the CI log is public.
- To find the place of a finding, run gitleaks on your computer, not in the CI. It shows the rule, the file, the
  line (and the commit), with the value redacted. For a finding in the commits of `HEAD`:

  ```sh
  docker run --rm -v "$PWD:/repo:ro" zricethezav/gitleaks:v8.30.1 git /repo \
    --log-opts="HEAD --text --diff-merges=first-parent" --config /repo/tests/deploy/gitleaks.toml \
    --ignore-gitleaks-allow --redact --verbose
  ```

  For a finding in the tracked files (the same archive as the CI, also with your local changes):

  ```sh
  git ls-files -z | tar --null -T - -cf - | docker run -i --rm -v "$PWD:/repo:ro" --entrypoint sh \
    zricethezav/gitleaks:v8.30.1 -c "mkdir /scan && tar -xf - -C /scan && gitleaks dir /scan \
    --config /repo/tests/deploy/gitleaks.toml --ignore-gitleaks-allow --redact --verbose"
  ```
- If the scan finds a real secret, revoke the secret first, because the repo is public. Then remove it from the
  code.
- `tests/deploy/k4-secrets.sh` is a larger check of the deploy. It also scans all branches and the logs.

### Secret scan of the full public repo (B-137)

```sh
bash tests/deploy/public-secret-scan.sh
```

- All people can run this command from the repo root. It needs git, Docker, bash and the internet, and no GitHub
  token.
- The command makes a new, full clone of <https://github.com/DanielBlomma/pawkind> and removes it at the end. It
  gets all branches, all tags and the commits of all pull requests (`refs/pull/*/head`). It does not use your git
  config, your stored passwords or your git variables.
- Then it runs `tests/deploy/k4-secrets.sh` in the clone, with gitleaks v8.30.1 and the rules in
  `tests/deploy/gitleaks.toml` of `main` in the clone. The check reads the changes of each commit (also of each
  merge commit), the commit and tag messages, the files that only a tag holds, and the files of `main`. It also
  looks for database URLs with a password.
- Only the rules file can allow a value. The check ignores the allow comments of gitleaks in the files, and it fails
  when `main` has a `.gitleaksignore` file in its root folder.
- The last line is `PASS: no secret in the public repo`, with exit code 0. The command prints a `FAIL` line and
  ends with exit code 1 in these cases: it finds a secret, the clone is shallow, the clone or the fetch fails, or
  gitleaks does not complete a scan.
- The output has only fixed status lines and counts. It never shows a secret or a file name.
- A `skip` line shows that a key (for example `GEMINI_API_KEY`) is not in your environment. Then the command does
  not compare the repo with the value of that key.
- A git attribute cannot hide a file from the check: it reads the changes of each file as text.
- Limits: gitleaks does not scan the paths that its default rules ignore (for example images and `pnpm-lock.yaml`).
  The texts and comments of the pull requests on GitHub are not in the git repo, thus the command does not read them.
- The test `bash tests/deploy/public-secret-scan.test.sh` puts a false key on a branch, on a tag and in a pull
  request of a temporary repo. The command must find each one.

Recorded scan:

| Fact | Value |
| --- | --- |
| Date | 2026-12-30, 02:59 UTC |
| Commit of `main` | `46f6527249bb5a781914fcce8f6b5ebd2dfd12f4` |
| Scanner | gitleaks v8.30.1 (`zricethezav/gitleaks:v8.30.1`) |
| Command | `bash tests/deploy/public-secret-scan.sh` |
| Branches | 85 |
| Tags | 1 |
| Pull requests | 85 |
| Commits | 2029 |
| Result | `PASS: no secret in the public repo` (exit code 0) |

In this scan, the environment had the three project keys `KAGGLE_API_TOKEN`, `OPENAI_API_KEY` and `GEMINI_API_KEY`.
Their values had 0 hits in the history and in the files of `main`.

### Backup, restore and migration rollback (job `db-backup`)

```sh
bash tests/ci/db-backup-restore.sh
```

- Run it from the repo root. It needs Docker and uv. It starts its own PostgreSQL 16 container on
  `127.0.0.1:55432` and removes the container at the end. `DB_CHECK_PORT` and `DB_CHECK_NAME` change the port
  and the container name.
- The script never reads `DATABASE_URL`. It does not connect to staging or to your local database.
- The script prints `== STEP:` before each step. These are the steps:
  1. Start PostgreSQL and make the empty databases `source` and `restored`.
  2. `source`: `alembic upgrade head` and the demo data (`python -m app.seed`).
  3. `source`: add 3 donations, 1 sponsorship and 1 visit event, as the prototype adds them.
  4. Backup: `pg_dump -Fc` of `source`.
  5. Restore: `pg_restore --exit-on-error` into the empty database `restored`.
  6. Compare the rows: for each table, the count of rows and an md5 of all the values. Each table prints one
     line, `ok` or `DIFFERENT`.
  7. Compare the database objects (tables, indexes, constraints, triggers, functions) of the two databases,
     from `pg_restore --list`.
  8. Rollback: `alembic downgrade base` on `source`, with its data. Alembic does one revision at a time and
     prints `Running downgrade 0012 -> 0011` and so on. Then no revision and no object of the app stay.
  9. Upgrade: `alembic upgrade head`, again one revision at a time (`Running upgrade -> 0001` to `0012`).
  10. Load the demo data again. The counts of the demo shelters, animals and campaigns must agree with
      `services/api/app/seed/demo_fixtures.json`.
- The last line is `PASS: backup, restore and migration rollback`, with exit code 0. When a step fails, the
  last line is `FAIL step: ...` with the name of the step, and the exit code is 1.
- Expected output (shortened):

  ```text
  == STEP: compare: the same rows in each table
  ok campaigns: source (10, '...'), restored (10, '...')
  ok donation_simulations: source (25, '...'), restored (25, '...')
  == STEP: compare: the same database objects (tables, indexes, constraints, triggers, functions)
  ok 118 objects are the same
  == STEP: rollback: downgrade source one revision at a time to base
  revisions in alembic_version: 0, app objects left: none
  == STEP: load the demo data again
  demo records: {'shelters': 4, 'animals': 10, 'campaigns': 10}, fixtures: {'shelters': 4, 'animals': 10, 'campaigns': 10}
  PASS: backup, restore and migration rollback
  ```

- Last run: 2026-12-22, migrations `0001` to `0012`, result `PASS` (local Docker). The CI job `db-backup` runs
  the script on each pull request and on each push to `main`.

### Backup and restore of staging (a human does these steps)

The agents never do these steps, because staging is read-only for the agents. Use the Cloud SQL instance
`pawkind-staging` in the GCP project of `docs/deploy.md`, step 1.

1. Set the project: `export PROJECT_ID=pawkind-staging-XXXX`.
2. Make a backup before each risky change:

   ```sh
   gcloud sql backups create --instance=pawkind-staging --project="$PROJECT_ID" \
     --description="before CHANGE"
   gcloud sql backups list --instance=pawkind-staging --project="$PROJECT_ID"   # the new backup is SUCCESSFUL
   ```

3. Restore a backup only when the data of staging is broken.

   CAUTION: Make a new backup first (step 2). A restore replaces all data of the instance with the data of the
   backup. The changes after the backup and the point-in-time recovery logs of the instance are lost.

   ```sh
   gcloud sql backups restore BACKUP_ID --restore-instance=pawkind-staging --project="$PROJECT_ID" \
     --timeout=unlimited
   ```

4. Do this step only when the restore command of step 3 ended with exit code 0. The backup can have an older
   schema. Run the migrate job to get the newest schema and the demo data:

   ```sh
   gcloud run jobs execute pawkind-migrate --region=asia-southeast1 --wait --project="$PROJECT_ID"
   ```

5. Check the restore: open the staging URL of the README. Discover shows the campaigns, and a simulated
   donation gives a receipt.

More: [Cloud SQL restore](https://cloud.google.com/sql/docs/postgres/backup-recovery/restoring).
