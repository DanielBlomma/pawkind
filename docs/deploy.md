# Deploy to staging (GCP)

The workflow `.github/workflows/deploy.yml` deploys the web app and the API to Cloud Run after
each green CI run of a push to `main`. Before that works, Daniel does the one-time setup below.
Until the three repo variables of step 9 exist, the workflow skips with a notice and does not fail.

What the setup makes, all in `asia-southeast1` (Singapore):

| Resource                           | Name                                        | Approximate cost       |
| ---------------------------------- | ------------------------------------------- | ---------------------- |
| Cloud Run services                 | `pawkind-web`, `pawkind-api` (0–2 instances) | low, pay per request   |
| Cloud Run job (migrate and seed)   | `pawkind-migrate`                           | low, seconds per run   |
| Cloud SQL for PostgreSQL 16        | `pawkind-staging` (db-f1-micro, 10 GB)      | about 10–12 USD/month  |
| Artifact Registry (Docker)         | `pawkind`                                   | about 0.10 USD/GB      |
| Cloud Storage bucket               | `PROJECT_ID-media`                          | low                    |
| Private Cloud Storage bucket (step 11, optional) | `PROJECT_ID-models`            | almost zero            |
| Secret Manager secret              | `pawkind-db-password`                       | low                    |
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

## 10. The first deploy

The next green CI run of a push to `main` deploys staging. To deploy now, open
**Actions → CI**, open the newest run of `main` and select **Re-run all jobs**. When the
deploy is done, the summary of the run **Deploy staging** shows the staging URL. Put that URL
in the section "Staging" of the README.

## 11. The adoption model (optional)

The label "Needs extra help" needs the adoption model file. The file is trained on the
competition data, so it stays private (`docs/competition.md`, section 10). It is never in git,
in an image or in a public bucket. The shared service account `pawkind-run` gets read access to
the bucket, and only the API mounts it. You read the files one time with your own login, to
check the upload (11e).
Without this step, staging works as now and shows no label.

Do the steps in this sequence. If you use a new terminal, set the variables of steps 1 and 6 again:

```sh
export PROJECT_ID=pawkind-staging-XXXX        # the project id of step 1
export REGION=asia-southeast1
export REPO=$(gh repo view DanielBlomma/pawkind --json nameWithOwner --jq .nameWithOwner)
export RUN_SA=pawkind-run@$PROJECT_ID.iam.gserviceaccount.com
export CLOUDSDK_CORE_PROJECT="$PROJECT_ID"
```

### 11a. Get the model file and the manifest

Work in an empty folder on your computer. The manifest in the repo gives the file name and
the SHA-256 of the model file.

```sh
curl -fsSL -o adoption-manifest.json \
  "https://raw.githubusercontent.com/$REPO/main/ml/models/adoption-manifest.json"
export MODEL_FILE=$(python3 -c 'import json; print(json.load(open("adoption-manifest.json"))["file"])')
export EXPECTED=$(python3 -c 'import json; print(json.load(open("adoption-manifest.json"))["sha256"])')
```

Copy the model file from the factory server. The factory gives you `<factory-host>` and
`<path-on-factory>`.

```sh
scp "<factory-host>:<path-on-factory>/$MODEL_FILE" .
echo "$EXPECTED" | grep -Eq '^[0-9a-f]{64}$' && ACTUAL=$(shasum -a 256 "$MODEL_FILE") \
  && test "${ACTUAL%% *}" = "$EXPECTED" && echo "local SHA-256 OK" || echo "local SHA-256 FAIL"
```

### 11b. Make the private bucket and give the read access

```sh
gcloud storage buckets create "gs://$PROJECT_ID-models" --location="$REGION" \
  --uniform-bucket-level-access --public-access-prevention \
  && gcloud storage buckets add-iam-policy-binding "gs://$PROJECT_ID-models" \
    --member="serviceAccount:$RUN_SA" --role=roles/storage.objectViewer \
  && echo "11b OK" || echo "11b FAIL"
```

`pawkind-run` is the account of the API, the web app and the job. Only the API uses the file.
If 11b fails, do not upload a file. If the bucket exists from your earlier run, 11c checks it.

### 11c. Check that the bucket is private, before the upload

The commands check that public access prevention is `enforced`, that uniform bucket-level
access is on, that `pawkind-run` has `roles/storage.objectViewer` with no condition, and that
the policy has no `allUsers` or `allAuthenticatedUsers`.

```sh
CHECK=$(mktemp -d) && gcloud storage buckets describe "gs://$PROJECT_ID-models" \
  --format='value(public_access_prevention,uniform_bucket_level_access)' > "$CHECK/settings.txt" \
  && gcloud storage buckets get-iam-policy "gs://$PROJECT_ID-models" --format=json > "$CHECK/policy.json" \
  && grep -Eq '^enforced[[:space:]]+True$' "$CHECK/settings.txt" \
  && python3 -c 'import json, sys
b = json.load(open(sys.argv[2])).get("bindings", [])
members = {m for x in b for m in x["members"]}
reader = any(x["role"] == "roles/storage.objectViewer" and "condition" not in x
             and "serviceAccount:" + sys.argv[1] in x["members"] for x in b)
sys.exit(0 if reader and not members & {"allUsers", "allAuthenticatedUsers"} else 1)' "$RUN_SA" "$CHECK/policy.json" \
  && echo "11c OK" || echo "11c FAIL: do not upload"
[ -n "$CHECK" ] && rm -rf "$CHECK"
```

### 11d. Upload the two files

Do this step only when 11c gives "11c OK".

```sh
gcloud storage cp "$MODEL_FILE" adoption-manifest.json "gs://$PROJECT_ID-models/adoption/"
```

You can also upload the two files in the Cloud Console: **Cloud Storage → Buckets →
`PROJECT_ID-models`**, make the folder `adoption`, then **Upload files**. Then do 11e.

### 11e. Check the two uploaded files

`gcloud storage hash` gives no SHA-256, thus the commands read the two files back from the
bucket. The manifest must be the same as your local manifest, and the model file must have the
SHA-256 of the manifest. A request with no login must get 401 or 403.

```sh
CHECK=$(mktemp -d) && echo "$EXPECTED" | grep -Eq '^[0-9a-f]{64}$' \
  && gcloud storage cp "gs://$PROJECT_ID-models/adoption/$MODEL_FILE" \
    "gs://$PROJECT_ID-models/adoption/adoption-manifest.json" "$CHECK/" \
  && cmp adoption-manifest.json "$CHECK/adoption-manifest.json" \
  && ACTUAL=$(shasum -a 256 "$CHECK/$MODEL_FILE") && test "${ACTUAL%% *}" = "$EXPECTED" \
  && CODE=$(curl -s -o /dev/null -w '%{http_code}' \
    "https://storage.googleapis.com/$PROJECT_ID-models/adoption/$MODEL_FILE") \
  && { [ "$CODE" = 401 ] || [ "$CODE" = 403 ]; } \
  && echo "11e OK" || echo "11e FAIL: do not do 11f"
[ -n "$CHECK" ] && rm -rf "$CHECK"
```

### 11f. Turn on the model for the deploy

Set the variable only when 11c and 11e both give "OK":

```sh
gh variable set ADOPTION_MODEL_EXISTS --repo "$REPO" --body true
```

The next deploy gives the API the two files. To turn the model off, delete the variable with
`gh variable delete ADOPTION_MODEL_EXISTS --repo "$REPO"`.

### 11g. Delete the local copy

```sh
rm -f "$MODEL_FILE" adoption-manifest.json
```

## What each deploy does

1. Builds the two images of the tested commit and pushes them to Artifact Registry.
2. Runs the job `pawkind-migrate` (`migrate-and-seed.sh`): the newest schema and the demo fixtures.
3. Deploys `pawkind-api`, then `pawkind-web` with `API_URL` set to the API.
4. Runs `infra/smoke-check.sh`: `GET /health` of the API, and the English browse page must show
   campaigns, the Demo label and the simulation notice. The workflow fails when the check fails.

Cloud Run gets the database password only from Secret Manager (`PGPASSWORD`). The workflow
never reads it.

## Stop staging

To stop the costs of Cloud SQL, stop the instance. The web app then shows its error state.

```sh
gcloud sql instances patch pawkind-staging --activation-policy=NEVER    # stop
gcloud sql instances patch pawkind-staging --activation-policy=ALWAYS   # start again
```

To delete all of staging, delete the project with `gcloud projects delete "$PROJECT_ID"`.
