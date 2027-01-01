# PawKind

PawKind is a mobile-first, accessible, multilingual fundraising web app for animal shelters,
rescuers, donors and company sponsors. PawKind is a working name. All payments are simulated.

To start the app on your computer, follow [Local setup](#local-setup) from the first step to the
last step. To see the parts of PawKind and how they work together, read
[docs/architecture.md](docs/architecture.md). To see the source and the license of each dataset, model and
asset, read [docs/licenses.md](docs/licenses.md).

## Repository layout

| Folder                   | Content                                                           |
| ------------------------ | ----------------------------------------------------------------- |
| `apps/web`               | Web app: Next.js (App Router), TypeScript, ESLint, Vitest         |
| `services/api`           | API: FastAPI on Python 3.12, uv, ruff, mypy, pytest               |
| `services/workflows`     | Job queue and AI worker on PostgreSQL (no Redis)                  |
| `packages/design-system` | Shared design tokens, themes and React components                 |
| `ml/notebooks`           | ML notebooks: Python 3.12, uv, Jupyter, ruff, pytest              |
| `ml/models`              | Manifests of the ML models, and the model files that can be public |
| `ml/species-gate`        | List of the open-licensed photos for the cat or dog gate          |
| `infra`                  | Scripts for staging: smoke check and model files                  |
| `tests/e2e`              | End-to-end and accessibility tests: Playwright and axe-core       |
| `tests/ci`               | Scripts of the CI: audit, secret scan and database backup         |
| `tests/deploy`           | Checks of the deploy, the images and the model files              |
| `tests/docs`             | Checks of the documents                                           |
| `docs`                   | Documentation. [docs/README.md](docs/README.md) has the list      |

`apps/web`, `packages/design-system` and `tests/e2e` are pnpm workspaces.

## Local setup

Follow the steps in this sequence. You need two terminals: one for the API and one for the web app.
The commands are for macOS, Linux and WSL on Windows.

### Prerequisites

- Git
- Node.js 24 (see `.nvmrc`)
- pnpm 12. Run `corepack enable` one time. Corepack comes with Node.js 24, and it uses the version
  in the `packageManager` field of `package.json`.
- [uv](https://docs.astral.sh/uv/). uv installs Python 3.12 when it is not on your computer.
- Docker with Docker Compose. Docker must run.

### Step 1: Get the code

```sh
git clone https://github.com/DanielBlomma/pawkind.git
cd pawkind
pnpm install
```

You see: `Done in`, with the time and the version of pnpm.

### Step 2: Make the environment file

```sh
cp .env.example .env
```

Open `.env` in an editor and give a value to each necessary variable:

| Variable            | Necessary | Value                                                             |
| ------------------- | --------- | ----------------------------------------------------------------- |
| `POSTGRES_USER`     | Yes       | A name, for example `pawkind`                                     |
| `POSTGRES_PASSWORD` | Yes       | A new local password. Use only letters and digits                 |
| `POSTGRES_DB`       | Yes       | A name, for example `pawkind`. Do not use `pawkind_e2e`, because the [e2e tests](#checks) delete data in it |
| `POSTGRES_PORT`     | Yes       | `5432`                                                            |
| `DATABASE_URL`      | Yes       | `postgresql+psycopg://USER:PASSWORD@localhost:PORT/DB`, with the four values above |
| `API_URL`           | Yes       | `http://localhost:8000`                                           |
| `WEB_URL`           | No        | `http://localhost:3000`. Empty: the Share kit of a campaign shows no posts |
| `GEMINI_API_KEY`    | No        | Leave it empty. See [the worker](#optional-the-worker-of-the-ai-drafts) |
| `DRAFT_MODEL`       | No        | Leave it empty. The worker then uses its default model            |
| `EVENT_IP_SALT`     | No        | Leave it empty. The API then keeps no hash of an IP address       |
| `API_IMAGE_PORT`, `WEB_IMAGE_PORT` | No | Leave them empty. Only [Container images](#container-images) uses them |

Never commit `.env`. Do not use a real password in it.

### Step 3: Start PostgreSQL

```sh
docker compose up -d --wait
```

You see: the container of `postgres` is `Healthy`. PostgreSQL 16 listens only on your computer, at
`POSTGRES_PORT`.

### Step 4: Make the database schema

In the same terminal, load `.env` and go to the folder of the API. Then run the migrations:

```sh
set -a; . ./.env; set +a
cd services/api
uv run alembic upgrade head
```

The first `uv run` installs the Python packages.

You see: one `Running upgrade` line for each migration, and no error. A second run shows no
`Running upgrade` line, because the schema is the newest.

### Step 5: Load the demo data

```sh
uv run python -m app.seed
```

You see: `The demo fixtures are in the database.` A second run adds no duplicate records.

### Step 6: Start the API

```sh
uv run uvicorn app.main:app --reload --port 8000
```

You see: `Application startup complete.` Two lines tell that there is no adoption-wait model and no
species model. This is correct, because these model files are not in git
([ml/models/README.md](ml/models/README.md)). The app works without them.

Keep this terminal open. Open http://localhost:8000/campaigns in a browser (or the address in
`API_URL`, with `/campaigns`). You see a list that starts with `milo-vaccines`. This proves that the API reads the demo data.

### Step 7: Start the web app

Open a second terminal in the root folder of the repository. Load `.env` there too, because the web
app does not read this file:

```sh
set -a; . ./.env; set +a
pnpm dev
```

You see: `Ready in`, and the address `http://localhost:3000`. Keep this terminal open.

### Step 8: Open the app

Open **http://localhost:3000/en** (or the address of step 7, with `/en`). You see the Discover page with the demo campaigns, for example
"Vaccines for Milo" and "Leg surgery for Bella", each with the label "Demo". The button "See all 8
campaigns" shows all of them. For the page in Bahasa Melayu, change `/en` to `/ms`.

The setup is complete. To stop the API and the web app, push Ctrl+C in each terminal. To stop
PostgreSQL, run `docker compose down` in the root folder. The data stays for the next start. The next
time, do steps 3, 4, 6 and 7.

### Optional: the worker of the AI drafts

The app starts and shows the campaigns without this worker. The worker runs the jobs of a shelter:
the campaign draft, the translations and the posts of the Share kit. To start it, open a third
terminal in the root folder of the repository:

```sh
set -a; . ./.env; set +a
cd services/workflows
PYTHONPATH=../api uv run python -m workflows
```

You see: `The worker runs. Push Ctrl+C to stop it.`

| Job                     | Worker and model key        | Worker, no model key                       | No worker                                   |
| ----------------------- | --------------------------- | ------------------------------------------ | ------------------------------------------- |
| Campaign draft          | The AI selects the template | The template draft, at once                | The template draft, after 30 seconds        |
| Posts of the Share kit  | The AI selects the texts    | The standard texts                         | An error message                            |
| Translation of the text | The AI translates the text  | Only the original text, with a note        | Only the original text, with a note, after 5 minutes |

The model key is `GEMINI_API_KEY`, a key of the Google Gemini API. A key can cost money.
[docs/deploy.md](docs/deploy.md), step 11, tells how to get one. The Share kit also needs `WEB_URL`.
More details are in [services/workflows/README.md](services/workflows/README.md).

### Common faults

After each change in `.env`, load it again in each terminal, and start the programs again.

| What you see | Cause | Solution |
| --- | --- | --- |
| `required variable POSTGRES_USER is missing a value` (or another name) | The variable is empty in `.env` | Do step 2 again |
| `Set DATABASE_URL. See .env.example and the README.` | `DATABASE_URL` is empty, or the terminal did not load `.env` | Give it a value, and run `set -a; . ./.env; set +a` in the root folder |
| `Bind for 127.0.0.1:5432 failed: port is already allocated`, or `address already in use` in step 3 | Another program uses the port of PostgreSQL | Set a different `POSTGRES_PORT`, and the same port in `DATABASE_URL` |
| `address already in use` in step 6 | Another program uses port 8000 | Stop that program. Or start the API with `--port 8001` and set `API_URL` to `http://localhost:8001` |
| `Port 3000 is in use`, and Next.js gives a different port | Another program uses port 3000 | Open the address that Next.js gives. Set `WEB_URL` to it |
| `connection failed` with `Connection refused` | PostgreSQL does not run, or the port in `DATABASE_URL` is wrong | Do step 3 again. Compare the port with `POSTGRES_PORT` |
| `password authentication failed` | `DATABASE_URL` has a different user or password, or you changed `POSTGRES_USER` or `POSTGRES_PASSWORD` after the first start | Correct `DATABASE_URL`. Or make a new database: run `docker compose down -v`, which deletes all the data, and do steps 3 to 5 again |
| `The database schema is missing.` | You did not do step 4 | Do step 4, then step 5 |
| The web app shows "Sorry, we cannot show the campaigns now." | The API does not run, `API_URL` is empty or wrong, or the database has no schema | Open the address that the API terminal shows after `Uvicorn running on`, with `/campaigns`. When it shows no list, do steps 3 to 6 again. When it shows the list, set `API_URL` to this address and do step 7 again |
| Discover shows "No campaigns found" | The database has no demo data | Do step 5 |

## Work with the database

The API keeps its data in PostgreSQL 16. The models are in `services/api/app/db/models`, and the
Alembic migrations are in `services/api/migrations`. Run the `uv` commands of this section in
`services/api`, in a terminal that loaded `.env` (step 4 of [Local setup](#local-setup)).

- **Reset the demo data.** Run `pnpm demo:reset` in the root folder of the repository. It loads
  `.env` itself. It deletes the simulated donations and sponsorships that you made (`is_demo` false)
  and all donor accounts that are not demo data. It keeps the demo fixtures, also the demo
  donations. The facilitator of a usability session runs it after each session
  ([docs/usability/moderator-guide.md](docs/usability/moderator-guide.md), section 5).
- **Remove all tables.** Run `uv run alembic downgrade base`. This deletes all the data.
- **Add a migration** after a change to the models. Run
  `uv run alembic revision --autogenerate -m "..."`, and read the new file before you commit it.

Each demo record has `is_demo` set. The tables where each row belongs to one shelter are in
`TENANT_SCOPED_TABLES` (`services/api/app/db/tenancy.py`). Each of them has a `shelter_id` that is
not null.

The database tests make a new database on the server of `DATABASE_URL` and delete it after the
test. Without `DATABASE_URL`, `uv run pytest` skips them on your computer. In CI they never skip.

## Try the API

Start the API first (steps 1 to 6 of [Local setup](#local-setup)). Run the commands in a second
terminal that loaded `.env`, because they use the address in `API_URL`. The API documentation is at
this address with `/docs`, and the OpenAPI schema is at this address with `/openapi.json`. The
contract tests in `services/api/tests/api` check the responses against this schema.

- **Check that the API runs.** The answer is `{"status":"ok"}`. This check does not read the
  database.

  ```sh
  curl "$API_URL/health"
  ```

- **Get the published campaigns.** The API never shows a draft campaign or a campaign in review.

  ```sh
  curl "$API_URL/campaigns"
  curl "$API_URL/campaigns?q=vaksin&locale=ms&species=cat"
  curl "$API_URL/campaigns/milo-vaccines"
  ```

  The list accepts a search text `q`, the search language `locale` (`en` or `ms`) and the
  filters `species`, `location` and `cause`. The search looks in the campaign name, the purpose,
  the animal name and the shelter name, and ignores case and accents. An unknown campaign id, a
  draft, a rejected campaign or a campaign in review gives the status 404.

- **Record a simulated donation.** No money moves, and the request has no card data and no donor
  details. Send a new uuid in `Idempotency-Key` for each donation:

  ```sh
  curl -X POST "$API_URL/donations" \
    -H "Content-Type: application/json" -H "Idempotency-Key: $(uuidgen)" \
    -d '{"campaign_id": "milo-vaccines", "amount": 25}'
  ```

  The answer is a receipt with `"simulated": true`. The same key again adds no record and gives
  the same receipt. The same key with another campaign or amount gives 409. An amount below
  RM 5 or above RM 10,000 gives 422. The raised amount of a campaign is the sum of its donation
  records: the seed demo donations and the recorded simulated donations.

- **Record a simulated sponsorship:** one amount for one or more campaigns. The web app splits
  the amount as evenly as possible in whole sen. If the amount does not divide exactly, the first
  parts get one extra sen each. For example, RM 100 in 3 parts gives RM 33.34, RM 33.33 and
  RM 33.33. The API records the full amount and the campaign ids. No money moves, and the request
  has no company name and no card data:

  ```sh
  curl -X POST "$API_URL/sponsorships" \
    -H "Content-Type: application/json" -H "Idempotency-Key: $(uuidgen)" \
    -d '{"campaign_ids": ["milo-vaccines", "bella-leg-surgery"], "amount": 500}'
  ```

  The answer has `"simulated": true`. The same key again adds no record. The same key with
  other campaigns or another amount gives 409. An amount below RM 100 or above RM 50,000 gives
  422, and an unknown campaign gives 404. A sponsorship does not change the raised amounts.

- **Make a login account** for a shelter member or the moderator. Run the command in `services/api`,
  in a terminal that loaded `.env`. It asks for the password and does not show it:

  ```sh
  uv run python -m app.auth member --shelter paws-haven-kl --email staff@example.org
  ```

  The roles, the endpoints that each role can use and the login are in
  [docs/authz.md](docs/authz.md).

## Container images

The web app and the API each have a production image for Cloud Run. The images contain no
secret, no `.env` file and no Kaggle data: `.dockerignore` and `services/api/.dockerignore` let
in only the files that the app needs. Each image reads its settings from environment variables
at run time:

| Image         | Dockerfile                | Build context  | Necessary variables | Optional variables |
| ------------- | ------------------------- | -------------- | ------------------- | ------------------ |
| `pawkind-web` | `apps/web/Dockerfile`     | repo root      | `API_URL`           | `PORT` (default 8080), `WEB_SERVER_PROOF` ([docs/deploy.md](docs/deploy.md), step 13) |
| `pawkind-api` | `services/api/Dockerfile` | `services/api` | `DATABASE_URL`      | `PORT` (default 8080), `WEB_URL`, `GEMINI_API_KEY` ([docs/deploy.md](docs/deploy.md), step 11), `EVENT_IP_SALT`, and the photo, model and rate limit settings of `.github/workflows/deploy.yml` |

Build the two images from the repo root:

```sh
docker build -f apps/web/Dockerfile -t pawkind-web .
docker build --build-context workflows=services/workflows -t pawkind-api services/api
```

The API image also runs the AI draft worker of `services/workflows` (B-81), with the same
database. `services/api/start.sh` starts the worker and the API.

The API image has the command `./migrate-and-seed.sh`. It brings the database of `DATABASE_URL`
to the newest schema and loads the demo fixtures. A second run adds no duplicates. Run it after
each deploy, before the new API gets requests.

Run the two images locally against the PostgreSQL of `docker-compose.yml`. The services `api`
and `web` start only with the profile `images`. They use the `POSTGRES_*` values of `.env` (step 2 of
[Local setup](#local-setup)). First stop the API and the web app of "Local setup", because the images
use the same ports. To use other ports, set `API_IMAGE_PORT` and `WEB_IMAGE_PORT` in `.env`.

1. Build the images, then migrate the database and load the demo fixtures:

   ```sh
   docker compose --profile images build
   docker compose --profile images run --rm api ./migrate-and-seed.sh
   ```

2. Start PostgreSQL, the API and the web app:

   ```sh
   docker compose --profile images up -d
   ```

3. Check the API with `curl http://localhost:8000/health`, and open the browse page at
   http://localhost:3000/en. When you set `API_IMAGE_PORT` or `WEB_IMAGE_PORT`, use these ports.
4. Stop the containers with `docker compose --profile images down`.

## Checks

Run all checks for the web app, the design system, the API, the workflows and the ML code with one
command, from the repository root. Load `.env` first (step 4 of [Local setup](#local-setup)), because
the database tests skip without `DATABASE_URL`:

```sh
pnpm check
```

The command stops at the first check that fails. The CI runs the same checks on each pull request,
and more (see [Continuous integration](#continuous-integration)). You can also run each check alone.

Web app and design system (from the repository root):

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

API (from `services/api`):

```sh
uv run ruff check
uv run ruff format --check
uv run mypy
uv run pytest
```

Workflows (from `services/workflows`). See [services/workflows/README.md](services/workflows/README.md):

```sh
uv run ruff check
uv run ruff format --check
uv run mypy
uv run pytest
```

ML code (from `ml`). To run the notebooks, see [ml/notebooks/README.md](ml/notebooks/README.md):

```sh
uv run ruff check
uv run ruff format --check
uv run pytest
```

End-to-end and accessibility tests (from the repository root). The CI does not run them. The
tests build the web app and start it on port `E2E_PORT_BASE`,
else 11000. They start the API on the next port, after they upgrade the database and load the demo
data. The other test servers use ports up to `E2E_PORT_BASE` + 8, and the stub of the Gemini API uses
`E2E_PORT_BASE` + 20. Without `E2E_PORT_BASE`, the stub uses a free port. The tests also start the worker of `services/workflows` without a model key,
thus no test calls the paid model.

Use a separate database for these tests, because they delete simulated donations, sponsorships,
donor accounts and uploaded photos. PostgreSQL must run. Open a new terminal in the root folder of
the repository, and make the database `pawkind_e2e` one time. When `POSTGRES_DB` in your `.env` is
already `pawkind_e2e`, use a different name in the two commands with this name:

```sh
set -a; . ./.env; set +a
docker compose exec postgres createdb -U "$POSTGRES_USER" pawkind_e2e
pnpm --filter @pawkind/e2e exec playwright install chromium
```

Then select this database in the terminal, and run the tests:

```sh
set -a; . ./.env; set +a
export DATABASE_URL="${DATABASE_URL%/*}/pawkind_e2e"
pnpm e2e
```

A simulated donation adds to the raised amount in the API database. Thus Playwright runs the tests
in this sequence:

1. The global setup deletes the simulated donations and sponsorships, the donor accounts and the
   uploaded photos of the database, and hides the campaigns of earlier e2e runs. The demo fixtures
   stay.
2. `chromium` runs all the specs that are not in `donations`. They read the seed amounts. Then
   `public-reset` hides the campaigns that these specs sent or approved.
3. `donations` runs the specs that change the amounts or other demo data, one test at a time: the
   specs in `specs/donate/` and `specs/b9/`, `specs/b52t/k2-seed.spec.ts`, and each spec in a folder
   `specs/<name>/db/`. Put each new spec that pushes Confirm on the review page in `specs/donate/`.
   Put each other new spec that changes the demo data in `specs/<name>/db/`. This spec must remove
   the rows that it adds.
4. The global teardown does the same as the global setup.

To run only one file, use the same terminal and add `--no-deps`, for example
`pnpm --filter @pawkind/e2e exec playwright test --no-deps specs/donate/journey`. With `--no-deps`,
the two projects can run at the same time. The `donations` project still runs one test at a time,
and the global setup and teardown still run only before and after all tests.

## Continuous integration

`.github/workflows/ci.yml` runs on each pull request and on each push to `main`. It has these
jobs:

- `web`: lint, type check, unit tests and build of `apps/web`, the type check and unit tests of
  `packages/design-system`, and the type check of `tests/e2e`.
- `api`: lint, format check, type check, unit tests and database tests of `services/api`, with
  a PostgreSQL 16 service.
- `workflows`: lint, format check, type check and database tests of `services/workflows`, with
  a PostgreSQL 16 service.
- `ml`: lint, format check and unit tests of `ml`. The CI does not download the Kaggle data.
- `audit`: `tests/ci/dependency-audit.sh` checks the locked packages for known faults. It fails only
  on a critical finding.
- `secrets`: `tests/ci/secret-scan.sh` looks for secrets in the git history and in the files.
- `db-backup`: `tests/ci/db-backup-restore.sh` proves the backup, the restore and the rollback of the
  database.
- `model-file`: builds the two images and runs `tests/deploy/no-model-file.py`. It fails when
  a file name in the newest commit or in an image layer ends in `.weights.json`. It also fails when a
  file in the git history or in an image layer has the SHA-256 of a private model file in the
  manifests of `ml/models`.

A job fails when a step fails, for example a lint error or a failing test.
[docs/security-review.md](docs/security-review.md) tells how to run and read `audit`, `secrets` and
`db-backup`.

## Staging

- [PawKind in English](https://pawkind-web-k3plsgdxoq-as.a.run.app/en)
- [PawKind in Malay](https://pawkind-web-k3plsgdxoq-as.a.run.app/ms)
- [API health check](https://pawkind-api-k3plsgdxoq-as.a.run.app/health)

Each green CI run of a push to `main` deploys the web app and the API to Cloud Run
(`.github/workflows/deploy.yml`). A smoke check then proves that `GET /health` of the API and
the main pages work: the browse page in English and Malay, one campaign page and its donation page, the
demo shelter, the demo moderator and the sponsor page. Then the workflow makes a release tag
(`release-` and the UTC time of the deploy) that points to the deployed commit. See [the deployment guide](docs/deploy.md) for the Google Cloud
setup, GitHub variables and instructions for stopping staging.

## Branch protection (Daniel sets this on GitHub)

Go to **Settings → Branches** (or **Settings → Rules → Rulesets**) and add a rule for `main`:

1. Require a pull request before merging.
2. Require 1 approval.
3. Dismiss stale pull request approvals when new commits are pushed.
4. Require status checks to pass before merging. Select the checks `web`, `api`, `workflows`, `ml`, `model-file`, `audit`, `secrets` and `db-backup`.
   GitHub shows the checks after the CI has run one time.
5. Require branches to be up to date before merging.
6. Require conversation resolution before merging.
7. Do not allow force pushes.
8. Do not allow deletions.

## Secrets

Do not put secrets in the repository. `.env.example` lists the variables of the local setup, without
values. [docs/deploy.md](docs/deploy.md) tells how staging gets its secrets. Keep real values in `.env` (ignored by git) or in GitHub secrets.
