# Deploy to staging (GCP)

The workflow `.github/workflows/deploy.yml` deploys the web app and the API to Cloud Run after
each green CI run of a push to `main`. The API service also runs the AI draft worker of
`services/workflows`. Before that works, Daniel does the one-time setup below.
Until the three repo variables of step 9 exist, the workflow skips with a notice and does not fail.

What the setup makes, all in `asia-southeast1` (Singapore):

| Resource                           | Name                                        | Approximate cost       |
| ---------------------------------- | ------------------------------------------- | ---------------------- |
| Cloud Run services                 | `pawkind-web` (0–2), `pawkind-api` (0–1 instances) | low, pay per request |
| Cloud Run job (migrate and seed)   | `pawkind-migrate`                           | low, seconds per run   |
| Cloud SQL for PostgreSQL 16        | `pawkind-staging` (db-f1-micro, 10 GB)      | about 10–12 USD/month  |
| Artifact Registry (Docker)         | `pawkind`                                   | about 0.10 USD/GB      |
| Cloud Storage bucket               | `PROJECT_ID-media`                          | low                    |
| Secret Manager secrets             | `pawkind-db-password`, `gemini-api-key` (step 11, optional), `pawkind-web-server-proof` (step 12) | low |
| Service accounts                   | `pawkind-deployer`, `pawkind-run`           | free                   |
| Workload Identity Federation       | pool and provider `github`                  | free                   |
| Budget alarm                       | 30 USD/month, e-mail at 50 %, 90 % and 100 % | free                   |

No step writes a secret to the screen, to a file or to the repo. GitHub gets no key file: it
logs in with Workload Identity Federation, and only from the deploy workflow on `main` of `DanielBlomma/pawkind`.

## Before you start

- Install the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) and the
  [GitHub CLI](https://cli.github.com/). Log in with `gcloud auth login` and `gh auth login`.
- Find your billing account id with `gcloud billing accounts list`.
- Run all steps in one terminal, because the later steps use the variables of step 1.

## 1. Set the variables

Select a project id that nobody uses yet (6–30 characters: lowercase letters, digits and `-`).

```sh
export PROJECT_ID=pawkind-staging-XXXX        # your new project id
export BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX   # from gcloud billing accounts list
export REGION=asia-southeast1
export REPO=$(gh repo view DanielBlomma/pawkind --json nameWithOwner --jq .nameWithOwner)
export BUDGET=30USD                           # use the billing account currency
```

## 2. Make the project and turn on the APIs

```sh
gcloud projects create "$PROJECT_ID" --name="PawKind staging"
gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT"
export CLOUDSDK_CORE_PROJECT="$PROJECT_ID"
gcloud services enable run.googleapis.com sqladmin.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  storage.googleapis.com billingbudgets.googleapis.com cloudresourcemanager.googleapis.com
export PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
```

## 3. Budget alarm

Check the currency with `gcloud billing accounts describe "$BILLING_ACCOUNT" --format='value(currencyCode)'`.
For a Swedish account, set the monthly amount in kronor, for example `export BUDGET=316SEK`.
If a newly created project denies access, check your project role and allow a few minutes for it to take effect.

```sh
gcloud billing budgets create --billing-account="$BILLING_ACCOUNT" \
  --display-name="PawKind staging" --budget-amount="$BUDGET" \
  --filter-projects="projects/$PROJECT_ID" \
  --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
```

The billing account administrators get an e-mail at each threshold. A budget does not stop
the services: when the costs are too high, stop them with step "Stop staging" below.

## 4. Artifact Registry and the bucket

```sh
gcloud artifacts repositories create pawkind --repository-format=docker --location="$REGION"
gcloud storage buckets create "gs://$PROJECT_ID-media" --location="$REGION" \
  --uniform-bucket-level-access --public-access-prevention
```

## 5. Cloud SQL and the database password

The instance takes about 10 minutes to start. `openssl` makes the database password and sends it
directly to Secret Manager. Cloud SQL then gets it from Secret Manager. The terminal never shows it.

```sh
gcloud sql instances create pawkind-staging --database-version=POSTGRES_16 --edition=enterprise \
  --tier=db-f1-micro --region="$REGION" --availability-type=zonal --storage-size=10GB
gcloud sql databases create pawkind --instance=pawkind-staging
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create pawkind-db-password --data-file=-
DB_LOGIN=$(gcloud secrets versions access "projects/$PROJECT_ID/secrets/pawkind-db-password/versions/latest")
gcloud sql users create pawkind --instance=pawkind-staging --password=${DB_LOGIN}
unset DB_LOGIN
```

## 6. The service accounts

`pawkind-run` is the identity of the Cloud Run services and the job. `pawkind-deployer` is the
identity of the deploy workflow on GitHub.

```sh
gcloud iam service-accounts create pawkind-run --display-name="PawKind Cloud Run"
gcloud iam service-accounts create pawkind-deployer --display-name="PawKind GitHub deploy"
export RUN_SA=pawkind-run@$PROJECT_ID.iam.gserviceaccount.com
export DEPLOY_SA=pawkind-deployer@$PROJECT_ID.iam.gserviceaccount.com

# The app: connect to Cloud SQL, read the one secret, use the bucket.
gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$RUN_SA" \
  --role=roles/cloudsql.client --condition=None
gcloud secrets add-iam-policy-binding pawkind-db-password --member="serviceAccount:$RUN_SA" \
  --role=roles/secretmanager.secretAccessor
gcloud storage buckets add-iam-policy-binding "gs://$PROJECT_ID-media" \
  --member="serviceAccount:$RUN_SA" --role=roles/storage.objectAdmin

# The deploy: push images, deploy Cloud Run, and run Cloud Run as pawkind-run.
gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$DEPLOY_SA" \
  --role=roles/run.admin --condition=None
gcloud artifacts repositories add-iam-policy-binding pawkind --location="$REGION" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/artifactregistry.writer
gcloud iam service-accounts add-iam-policy-binding "$RUN_SA" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/iam.serviceAccountUser
```

## 7. Workload Identity Federation for GitHub

Only `.github/workflows/deploy.yml` on `main` in `DanielBlomma/pawkind` can use the deploy account.
The repository name must match GitHub's capitalization in both the condition and the IAM binding.

```sh
gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
gcloud iam workload-identity-pools providers create-oidc github --location=global \
  --workload-identity-pool=github --display-name="GitHub Actions" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository == '$REPO' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == '$REPO/.github/workflows/deploy.yml@refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"
```

## 8. Check the setup

```sh
gcloud sql instances describe pawkind-staging --format='value(state)'   # RUNNABLE
gcloud secrets versions list pawkind-db-password --format='value(state)' # enabled
```

## 9. Set the GitHub repo variables

These are variables, not secrets: they contain no password or key.

```sh
gh variable set GCP_PROJECT_ID --repo "$REPO" --body "$PROJECT_ID"
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --repo "$REPO" \
  --body "projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/github"
gh variable set GCP_SERVICE_ACCOUNT --repo "$REPO" --body "$DEPLOY_SA"
```

| Variable                         | Value                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `GCP_PROJECT_ID`                 | the project id of step 1                                                     |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/github` |
| `GCP_SERVICE_ACCOUNT`            | `pawkind-deployer@PROJECT_ID.iam.gserviceaccount.com`                        |
| `GEMINI_SECRET_EXISTS`           | optional: `true` after step 11                                               |
| `WEB_SERVER_PROOF_EXISTS`            | `true` after step 12                                                         |

## 10. The first deploy

The next green CI run of a push to `main` deploys staging. To deploy now, open
**Actions → CI**, open the newest run of `main` and select **Re-run all jobs**. When the
deploy is done, the summary of the run **Deploy staging** shows the staging URL. Put that URL
in the section "Staging" of the README.

## 11. The model key of the AI draft (optional)

The API service also runs the AI draft worker (B-81). Without a model key, the worker gives the
template draft, and the deploy does not fail. The AI drafts use the Google Gemini API. To let the
model select the draft, put the Gemini API key in Secret Manager. Set `PROJECT_ID` and `REPO` as
in step 1 first.

```sh
export CLOUDSDK_CORE_PROJECT="$PROJECT_ID"
export RUN_SA=pawkind-run@$PROJECT_ID.iam.gserviceaccount.com
# Paste the key and push Enter. The terminal does not show it, and tr removes the white space.
read -rs KEY && printf '%s' "$KEY" | tr -d '[:space:]' | gcloud secrets create gemini-api-key --data-file=-; unset KEY
# Only the identity of Cloud Run can read the key.
gcloud secrets add-iam-policy-binding gemini-api-key --member="serviceAccount:$RUN_SA" \
  --role=roles/secretmanager.secretAccessor
# This tells the deploy that the secret exists. The next deploy gives the key to the worker.
gh variable set GEMINI_SECRET_EXISTS --repo "$REPO" --body true
```

The next green CI run of `main` deploys the key. To use a new key, add a version with
`gcloud secrets versions add gemini-api-key --data-file=-` (the same `read` line as above), and
then deploy again. To stop the model, run `gh variable delete GEMINI_SECRET_EXISTS --repo "$REPO"`:
the next deploy removes the key from the API service.

Cloud Run gives the key to the worker as `GEMINI_API_KEY`. Until B-89 changes the model call from OpenAI to
Gemini, the worker does not use this key and gives the template draft. When the model fails, for
example with HTTP 429 (no credits), the worker gives the template draft at once. The worker never
writes the key to a log, an error or the data of a job.

## 12. The secret of the web app for the rate limits

The API limits the requests of each user (B-33, `docs/abuse-controls.md`). The users come to the
API through the web app, so the web app tells the API the address of each user. The API accepts
this address only with a secret that only the two services know. Until this step is done, the API
counts all users of staging as one client, so they share one limit (for example 60 donations in
10 minutes for all users). The deploy does not fail without the secret.

```sh
export CLOUDSDK_CORE_PROJECT="$PROJECT_ID"
export RUN_SA=pawkind-run@$PROJECT_ID.iam.gserviceaccount.com
# A new random value goes directly to Secret Manager. The terminal never shows it.
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create pawkind-web-server-proof --data-file=-
# Only the identity of Cloud Run can read the secret.
gcloud secrets add-iam-policy-binding pawkind-web-server-proof --member="serviceAccount:$RUN_SA" \
  --role=roles/secretmanager.secretAccessor
# This tells the deploy that the secret exists. The next deploy gives it to the API and the web app.
gh variable set WEB_SERVER_PROOF_EXISTS --repo "$REPO" --body true
```

The next green CI run of `main` deploys the secret. To use a new value, add a version with
`openssl rand -hex 32 | tr -d '\n' | gcloud secrets versions add pawkind-web-server-proof --data-file=-`,
and then deploy again. The deploy gives the API and the web app the same version.

## What each deploy does

1. Builds the two images of the tested commit and pushes them to Artifact Registry. The API image
   also has the AI draft worker of `services/workflows` (`services/api/start.sh` starts both).
2. Runs the job `pawkind-migrate` (`migrate-and-seed.sh`): the newest schema and the demo fixtures.
3. Deploys `pawkind-api` (the API and the worker, with the same database), then `pawkind-web` with
   `API_URL` set to the API. The worker gets `GEMINI_API_KEY` from the secret `gemini-api-key` only
   when the repo variable `GEMINI_SECRET_EXISTS` is `true` (step 11). The API and the web app get
   `WEB_SERVER_PROOF` from the secret `pawkind-web-server-proof` only when the repo variable
   `WEB_SERVER_PROOF_EXISTS` is `true` (step 12).
4. Runs `infra/smoke-check.sh`: `GET /health` of the API, and the English browse page must show
   campaigns, the Demo label and the simulation notice. The workflow fails when the check fails.

Cloud Run gets the database password (`PGPASSWORD`), the model key (`GEMINI_API_KEY`) and the
proxy secret (`WEB_SERVER_PROOF`) only from Secret Manager. The workflow never reads them.

The API service has no extra paid CPU (request-based billing, 0–1 instance). Cloud Run then
gives the container CPU only while it handles a request. Thus the draft requests of the editor
wait (max 3 s) while the worker does the job, and a new draft shows in a few seconds. The API has
max 1 instance, so that the draft requests go to the instance of the worker that has the job.

## Stop staging

To stop the costs of Cloud SQL, stop the instance. The web app then shows its error state.

```sh
gcloud sql instances patch pawkind-staging --activation-policy=NEVER    # stop
gcloud sql instances patch pawkind-staging --activation-policy=ALWAYS   # start again
```

To delete all of staging, delete the project with `gcloud projects delete "$PROJECT_ID"`.
