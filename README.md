# PawKind

PawKind is a mobile-first, accessible, multilingual fundraising web app for animal shelters,
rescuers, donors and company sponsors. PawKind is a working name. All payments are simulated.

## Repository layout

| Folder                   | Content                                                     |
| ------------------------ | ----------------------------------------------------------- |
| `apps/web`               | Web app: Next.js (App Router), TypeScript, ESLint, Vitest   |
| `services/api`           | API: FastAPI on Python 3.12, uv, ruff, mypy, pytest         |
| `services/workflows`     | Job queue and workflow runner on PostgreSQL (no Redis)      |
| `packages/design-system` | Shared design system (later task)                           |
| `ml/notebooks`           | ML notebooks: Python 3.12, uv, Jupyter, ruff, pytest        |
| `ml/models`              | ML model artifacts (later task)                             |
| `infra`                  | Staging smoke check and deployment notes                    |
| `tests/e2e`              | End-to-end and accessibility tests: Playwright and axe-core |
| `docs`                   | Documentation                                               |

`apps/web` and `packages/design-system` are pnpm workspaces.

## Prerequisites

- Node.js 24 (see `.nvmrc`)
- pnpm 12: run `corepack enable`. Corepack uses the version in the `packageManager` field of
  `package.json`.
- [uv](https://docs.astral.sh/uv/). uv installs Python 3.12 when it is not on your computer.
- Docker with Docker Compose

## Local setup

1. Clone the repository and go into the folder.
2. Copy the environment file, then give each variable a value:

   ```sh
   cp .env.example .env
   ```

   Never commit `.env`. Use a local password only, not a real credential.

3. Start PostgreSQL 16:

   ```sh
   docker compose up -d --wait
   ```

   PostgreSQL listens on `127.0.0.1` at the port in `POSTGRES_PORT`. Stop it with
   `docker compose down`. Add `-v` to delete the data too.

4. Install the web dependencies and start the web app on http://localhost:3000. The browse page
   and the campaign page get the campaigns from the API at `API_URL` (see "Start the API with the
   demo data"). Export the variables of `.env` first, because the web app does not read the
   `.env` file of the repository root:

   ```sh
   pnpm install
   set -a; . ./.env; set +a
   pnpm dev
   ```

   When the API does not answer, these pages show a short error message.

5. In a second terminal, install the API dependencies and start the API on
   http://localhost:8000:

   ```sh
   cd services/api
   uv sync
   uv run uvicorn app.main:app --reload --port 8000
   ```

   Check that the API runs: `curl http://localhost:8000/health` returns `{"status":"ok"}`.

## API database

The API keeps its data in PostgreSQL 16. The models are in `services/api/app/db/models`, and the
Alembic migrations are in `services/api/migrations`.

1. Start PostgreSQL (step 3 of "Local setup").
2. In `.env`, set `DATABASE_URL` with the values of `POSTGRES_USER`, `POSTGRES_PASSWORD`,
   `POSTGRES_PORT` and `POSTGRES_DB`, for example
   `postgresql+psycopg://USER:PASSWORD@localhost:PORT/DB`.
3. Export the variables of `.env` in your terminal:

   ```sh
   set -a; . ./.env; set +a
   ```

4. Go to `services/api` and upgrade the database to the newest schema:

   ```sh
   cd services/api
   uv run alembic upgrade head
   ```

5. Load the demo fixtures (the same demo shelters, animals, campaigns, progress updates and demo
   donations as the web prototype). Each record has `is_demo` set. You can run the command
   again: it adds no duplicate records.

   ```sh
   uv run python -m app.seed
   ```

6. To reset the demo data, delete the simulated donations and sponsorships that the prototype
   added (`is_demo` false). The command keeps the demo fixtures, also the demo donations. The
   facilitator of a usability session runs it after each session
   (`docs/usability/moderator-guide.md`, section 5). Run it in the root folder of the
   repository. It loads `.env` and runs `uv run python -m app.seed.reset` in
   `services/api`:

   ```sh
   pnpm demo:reset
   ```

To remove all tables, roll back the schema with `uv run alembic downgrade base`. To add a
migration after a change to the models, run `uv run alembic revision --autogenerate -m "..."` and
read the new file before you commit it.

The tables where each row belongs to one shelter are in `TENANT_SCOPED_TABLES`
(`services/api/app/db/tenancy.py`). Each of them has a `shelter_id` that is not null.

The database tests make a new database on the server of `DATABASE_URL` and delete it after the
test. Without `DATABASE_URL`, `uv run pytest` skips them on your computer. In CI they never skip.

## Start the API with the demo data

1. Do steps 1 to 5 of "API database". The API reads the database from `DATABASE_URL`.
2. In the same terminal (in `services/api`), start the API on http://localhost:8000:

   ```sh
   uv run uvicorn app.main:app --reload --port 8000
   ```

3. Get the published campaigns. The API never shows a draft campaign or a campaign in review.

   ```sh
   curl "http://localhost:8000/campaigns"
   curl "http://localhost:8000/campaigns?q=vaksin&locale=ms&species=cat"
   curl "http://localhost:8000/campaigns/milo-vaccines"
   ```

   The list accepts a search text `q`, the search language `locale` (`en` or `ms`) and the
   filters `species`, `location` and `cause`. The search looks in the campaign name, the purpose,
   the animal name and the shelter name, and ignores case and accents. An unknown campaign id, a
   draft or a campaign in review gives the status 404.

4. Record a simulated donation. No money moves, and the request has no card data and no donor
   details. Send a new uuid in `Idempotency-Key` for each donation:

   ```sh
   curl -X POST "http://localhost:8000/donations" \
     -H "Content-Type: application/json" -H "Idempotency-Key: $(uuidgen)" \
     -d '{"campaign_id": "milo-vaccines", "amount": 25}'
   ```

   The answer is a receipt with `"simulated": true`. The same key again adds no record and gives
   the same receipt. The same key with another campaign or amount gives 409. An amount below
   RM 5 or above RM 10,000 gives 422. The raised amount of a campaign is the sum of its donation
   records: the seed demo donations and the recorded simulated donations.

5. Record a simulated sponsorship: one amount that splits in equal parts over the campaigns.
   No money moves, and the request has no company name and no card data:

   ```sh
   curl -X POST "http://localhost:8000/sponsorships" \
     -H "Content-Type: application/json" -H "Idempotency-Key: $(uuidgen)" \
     -d '{"campaign_ids": ["milo-vaccines", "bella-leg-surgery"], "amount": 500}'
   ```

   The answer has `"simulated": true`. The same key again adds no record. The same key with
   other campaigns or another amount gives 409. An amount below RM 100 or above RM 50,000 gives
   422, and an unknown campaign gives 404. A sponsorship does not change the raised amounts.

6. Make a login account for a shelter member or the moderator. The command asks for the
   password and does not show it:

   ```sh
   uv run python -m app.auth member --shelter paws-haven-kl --email staff@example.org
   ```

   The roles, the endpoints that each role can use and the login are in
   [docs/authz.md](docs/authz.md).

The OpenAPI schema is at http://localhost:8000/openapi.json, and the API documentation is at
http://localhost:8000/docs. The contract tests in `services/api/tests/api` check the responses
against this schema.

## Container images

The web app and the API each have a production image for Cloud Run. The images contain no
secret, no `.env` file and no Kaggle data: `.dockerignore` and `services/api/.dockerignore` let
in only the files that the app needs. Each image reads its settings from environment variables
at run time:

| Image         | Dockerfile                  | Build context  | Variables                                 |
| ------------- | --------------------------- | -------------- | ----------------------------------------- |
| `pawkind-web` | `apps/web/Dockerfile`       | repo root      | `API_URL`, `PORT` (default 8080)          |
| `pawkind-api` | `services/api/Dockerfile`   | `services/api` | `DATABASE_URL`, `PORT` (default 8080), model key (optional, docs/deploy.md step 11) |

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
and `web` start only with the profile `images`. They use the `POSTGRES_*` values of `.env`.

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
   http://localhost:3000/en. To use other ports, set `API_IMAGE_PORT` and `WEB_IMAGE_PORT`.
4. Stop the containers with `docker compose --profile images down`.

## Checks

The CI runs the same commands on each pull request.

Run all checks for the web app, the API and the ML code with one command (from the repository root):

```sh
pnpm check
```

The command stops at the first check that fails. You can also run each check alone.

Web app (from the repository root):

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

Workflows (from `services/workflows`). See `services/workflows/README.md`:

```sh
uv run ruff check
uv run ruff format --check
uv run mypy
uv run pytest
```

ML code (from `ml`). To run the notebook, see `ml/notebooks/README.md`:

```sh
uv run ruff check
uv run ruff format --check
uv run pytest
```

End-to-end and accessibility tests (from the repository root). The first command installs
Chromium one time. The tests build the web app and start it on port `E2E_PORT_BASE`, else 11000.
They also start the API on the next port, after they upgrade the database and load the demo data,
and the worker of `services/workflows` without a model key (each AI campaign draft is then the
template draft, and no test calls the paid model). Thus PostgreSQL must run, and `DATABASE_URL` must be in the environment (see "API database"):

```sh
pnpm --filter @pawkind/e2e exec playwright install chromium
pnpm e2e
```

A simulated donation adds to the raised amount in the API database. Thus Playwright runs the tests
in this sequence:

1. The global setup deletes the donations and sponsorships of earlier e2e runs with the reset
   command (`app.seed.reset`). The seed donations stay.
2. `chromium` runs the specs that do not change the demo data. They read the seed amounts.
3. `donations` runs the specs that add, delete or change the demo data, one test at a time: the
   specs that make a donation (`specs/donate/` and `specs/b9/`), `specs/b52t/k2-seed.spec.ts`,
   and the specs in `specs/b20t/db/`, `specs/b31t/db/`, `specs/b32/db/` and `specs/b61t/db/`. Put each new spec that
   pushes Confirm on the review page in `specs/donate/`. Add each other new spec that changes the
   demo data to this project in `playwright.config.ts`. Each spec in a `db/` folder resets the demo
   data before it starts.
4. The global teardown deletes the donations of the e2e run again.

`donations` runs after `chromium`. To run only one file, add `--no-deps`, for example
`pnpm --filter @pawkind/e2e exec playwright test --no-deps specs/donate/journey`. With `--no-deps`,
the two projects can run at the same time. The `donations` project still runs one test at a time,
and the global setup and teardown still run only before and after all tests.

## Continuous integration

`.github/workflows/ci.yml` runs on each pull request and on each push to `main`. It has five
jobs:

- `web`: lint, type check, unit tests and build of `apps/web`.
- `api`: lint, format check, type check, unit tests and database tests of `services/api`, with
  a PostgreSQL 16 service.
- `workflows`: lint, format check, type check and database tests of `services/workflows`, with
  a PostgreSQL 16 service.
- `ml`: lint, format check and unit tests of `ml`. The CI does not download the Kaggle data.
- `model-file`: builds the two images and runs `tests/deploy/no-model-file.py`. It fails when a
  private model file (a `.weights.json` name, or the SHA-256 of a manifest in `ml/models`) is in
  the git history or in an image layer.

A job fails when a step fails, for example a lint error or a failing test.

## Staging

- [PawKind in English](https://pawkind-web-k3plsgdxoq-as.a.run.app/en)
- [PawKind in Malay](https://pawkind-web-k3plsgdxoq-as.a.run.app/ms)
- [API health check](https://pawkind-api-k3plsgdxoq-as.a.run.app/health)

Each green CI run of a push to `main` deploys the web app and the API to Cloud Run
(`.github/workflows/deploy.yml`). A smoke check then proves that `GET /health` of the API and
the browse page work. See [the deployment guide](docs/deploy.md) for the Google Cloud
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

Do not put secrets in the repository. `.env.example` lists each environment variable without a
value. Keep real values in `.env` (ignored by git) or in GitHub secrets.
