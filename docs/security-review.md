# Security review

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

- Run it in a full clone (not shallow). The script runs gitleaks v8.30.1 with the rules in
  `tests/deploy/gitleaks.toml`.
- Scan 1: each commit of `HEAD`, also the changes that a merge commit adds. On a pull request, `HEAD` is the merge
  commit, thus the scan includes each commit of the pull request.
- Scan 2: the files that git tracks.
- The job fails (exit 1) when a scan finds a secret. The log shows only `ok` or `FAIL` for each scan, because a
  finding can show a secret also in a file name, and the CI log is public.
- To find the place of a finding, run gitleaks on your computer, not in the CI. It shows the rule, the file, the
  line (and the commit), with the value redacted. For a finding in the commits of `HEAD`:

  ```sh
  docker run --rm -v "$PWD:/repo:ro" zricethezav/gitleaks:v8.30.1 git /repo \
    --log-opts="HEAD --diff-merges=first-parent" --config /repo/tests/deploy/gitleaks.toml --redact --verbose
  ```

  For a finding in the tracked files (the same archive as the CI, also with your local changes):

  ```sh
  git ls-files -z | tar --null -T - -cf - | docker run -i --rm -v "$PWD:/repo:ro" --entrypoint sh \
    zricethezav/gitleaks:v8.30.1 -c "mkdir /scan && tar -xf - -C /scan && gitleaks dir /scan \
    --config /repo/tests/deploy/gitleaks.toml --redact --verbose"
  ```
- If the scan finds a real secret, revoke the secret first, because the repo is public. Then remove it from the
  code.
- `tests/deploy/k4-secrets.sh` is a larger check of the deploy. It also scans all branches and the logs.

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
