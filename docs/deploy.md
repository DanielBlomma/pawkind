# Deploy to staging (GCP)

The workflow `.github/workflows/deploy.yml` deploys the web app and the API to Cloud Run after
each green CI run of a push to `main`. The API service also runs the AI draft worker of
`services/workflows`. The same workflow deletes the old visit events of staging one time each day
([The daily purge](#the-daily-purge)). Before that works, Daniel does the one-time setup below.
Until the three repo variables of step 9 exist, the workflow skips with a notice and does not fail.

What the setup makes, all in `asia-southeast1` (Singapore):

| Resource                           | Name                                        | Approximate cost       |
| ---------------------------------- | ------------------------------------------- | ---------------------- |
| Cloud Run services                 | `pawkind-web` (0–2), `pawkind-api` (0–1 instances) | low, pay per request |
| Cloud Run job (migrate and seed)   | `pawkind-migrate`                           | low, seconds per run   |
| Cloud Run job (daily purge)        | `pawkind-purge`                             | low, seconds per run   |
| Cloud SQL for PostgreSQL 16        | `pawkind-staging` (db-f1-micro, 10 GB)      | about 10–12 USD/month  |
| Artifact Registry (Docker)         | `pawkind`                                   | about 0.10 USD/GB      |
| Cloud Storage bucket               | `PROJECT_ID-media`                          | low                    |
| Private Cloud Storage bucket (step 12, optional) | `PROJECT_ID-models`            | almost zero            |
| Secret Manager secrets             | `pawkind-db-password`, `gemini-api-key` (step 11, optional), `pawkind-web-server-proof` (step 13) | low |
| Service accounts                   | `pawkind-deployer`, `pawkind-run`, `pawkind-model-upload` (step 12) | free |
| Workload Identity Federation       | pool and provider `github`                  | free                   |
| Budget alarm                       | 30 USD/month, e-mail at 50 %, 90 % and 100 % | free                   |
| E-mail alarms of the demo (step 14) | 1 e-mail channel, 2 checks, 2 alarms       | about 0.40 USD/month when the free credits of Cloud Run cover it, else maximum about 3.50 (step 14f) |

No step writes a secret to the screen or to the repo. Only step 12c writes a key to a
temporary file, and deletes it. GitHub gets no key file: it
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
Step 14 also sends this e-mail to the address that you select, and gives the budget a clear name.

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
| `WEB_SERVER_PROOF_EXISTS`            | `true` after step 13                                                         |

## 10. The first deploy

The next green CI run of a push to `main` deploys staging. To deploy now, open
**Actions → CI**, open the newest run of `main` and select **Re-run all jobs**. When the
deploy is done, the summary of the run **Deploy staging** shows the staging URL. Put that URL
in the section "Staging" of the README.

## 11. The model key of the AI draft (optional)

The API service also runs the AI draft worker (B-81). Without a model key, the worker gives the
template draft, and the deploy does not fail. The AI drafts use the Google Gemini API (the model
`gemini-3.8-flash`). To let the model select the draft, put the Gemini API key in Secret Manager.

1. Open <https://aistudio.google.com/apikey>, select **Create API key**, and copy the key. Do not
   paste it in a file, a chat or a terminal command.
2. Set `PROJECT_ID` and `REPO` as in step 1.
3. Run the commands below. At the `read` line, paste the key and push Enter.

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

Cloud Run gives the key to the worker as `GEMINI_API_KEY`. The worker sends it only in the header
of the request to the Gemini API. When the model fails, for example with HTTP 429 (no credits), a
wrong key or a redirect, the worker gives the template draft at once. The worker never writes the
key to a log, an error or the data of a job.

To check the key on staging after the deploy:

1. Log in as a member of an approved shelter, and make a new campaign until the draft step.
2. The editor shows **AI draft** when Gemini selected the draft. It shows **Template draft** when
   the model failed.
3. Open **AI and approval history** of the campaign. The AI model is `gemini-3.8-flash`.

To check the key on your computer first, do steps 1 to 4 of "Local setup" in the README.
Then run the live check in `services/workflows`. It makes two paid requests and never prints
the key:

```sh
read -rs GEMINI_API_KEY && export GEMINI_API_KEY
PYTHONPATH=../api uv run pytest tests/gemini_live.py -s
unset GEMINI_API_KEY
```

## 12. The adoption model (optional)

The label "Needs extra help" needs the adoption model file. The file is trained on the
competition data, so it stays private (`docs/competition.md`, section 10). It is never in git,
in an image or in a public bucket. You make a private bucket and an upload account with a
limited key. The factory uploads the file with the key and checks it. Each deploy then finds
the file by itself and gives it to the API. No repo variable is necessary.
Without this step, staging works as now and shows no label.

Do the steps in this sequence. If you use a new terminal, set the variables again:

```sh
export PROJECT_ID=pawkind-staging-XXXX        # the project id of step 1
export REGION=asia-southeast1
export REPO=$(gh repo view DanielBlomma/pawkind --json nameWithOwner --jq .nameWithOwner)
export RUN_SA=pawkind-run@$PROJECT_ID.iam.gserviceaccount.com
export DEPLOY_SA=pawkind-deployer@$PROJECT_ID.iam.gserviceaccount.com
export UPLOAD_SA=pawkind-model-upload@$PROJECT_ID.iam.gserviceaccount.com
export CLOUDSDK_CORE_PROJECT="$PROJECT_ID"
```

### 12a. Make the private bucket, the upload account and the access

`pawkind-run` (the API) and `pawkind-deployer` (the deploy finds the file) can only read.
`pawkind-model-upload` can write in this bucket only, and has no other access.

```sh
gcloud storage buckets create "gs://$PROJECT_ID-models" --location="$REGION" \
  --uniform-bucket-level-access --public-access-prevention \
  && gcloud iam service-accounts create pawkind-model-upload --display-name="PawKind model upload" \
  && gcloud storage buckets add-iam-policy-binding "gs://$PROJECT_ID-models" \
    --member="serviceAccount:$RUN_SA" --role=roles/storage.objectViewer > /dev/null \
  && gcloud storage buckets add-iam-policy-binding "gs://$PROJECT_ID-models" \
    --member="serviceAccount:$DEPLOY_SA" --role=roles/storage.objectViewer > /dev/null \
  && gcloud storage buckets add-iam-policy-binding "gs://$PROJECT_ID-models" \
    --member="serviceAccount:$UPLOAD_SA" --role=roles/storage.objectAdmin > /dev/null \
  && echo "12a OK" || echo "12a FAIL"
```

If an earlier run made the bucket or the account, the create command fails. Then run the
remaining commands of 12a one at a time, and do 12b.

### 12b. Check that the bucket is private

The commands check that public access prevention is `enforced`, that uniform bucket-level
access is on, that the three accounts have their role with no condition, and that the policy
has no `allUsers` or `allAuthenticatedUsers`.

```sh
CHECK=$(mktemp -d) && gcloud storage buckets describe "gs://$PROJECT_ID-models" \
  --format='value(public_access_prevention,uniform_bucket_level_access)' > "$CHECK/settings.txt" \
  && gcloud storage buckets get-iam-policy "gs://$PROJECT_ID-models" --format=json > "$CHECK/policy.json" \
  && grep -Eq '^enforced[[:space:]]+True$' "$CHECK/settings.txt" \
  && python3 -c 'import json, sys
b = json.load(open(sys.argv[4])).get("bindings", [])
members = {m for x in b for m in x["members"]}
def has(sa, role):
    return any(x["role"] == role and "condition" not in x and "serviceAccount:" + sa in x["members"] for x in b)
ok = has(sys.argv[1], "roles/storage.objectViewer") and has(sys.argv[2], "roles/storage.objectViewer") \
    and has(sys.argv[3], "roles/storage.objectAdmin")
sys.exit(0 if ok and not members & {"allUsers", "allAuthenticatedUsers"} else 1)' \
    "$RUN_SA" "$DEPLOY_SA" "$UPLOAD_SA" "$CHECK/policy.json" \
  && echo "12b OK" || echo "12b FAIL: do not make the key"
[ -n "$CHECK" ] && rm -rf "$CHECK"
```

### 12c. Give the upload key to the factory

Do this step only when 12b gives "12b OK". The key is a file for a short time only. Copy
its content to the factory with `/hemlighet GCP_UPLOAD_KEY`, and tell the factory your
`PROJECT_ID`. Then the command deletes the local file. Do not put the key in the repo,
in a GitHub variable or in a message.

```sh
KEYDIR=$(mktemp -d) && gcloud iam service-accounts keys create "$KEYDIR/key.json" \
  --iam-account="$UPLOAD_SA" && echo "Copy the content of $KEYDIR/key.json to the factory now."
# After you gave the key to the factory:
rm -rf "$KEYDIR"
```

### 12d. What the factory does

Each run of notebook 04 with the key runs `infra/upload-adoption-model.sh` at the end, in the
image of `ml/Dockerfile`. Without
the key, the notebook says that the upload is skipped. The script checks the SHA-256
of the model file against `ml/models/adoption-manifest.json`, and checks that a request with
no login gets 401 or 403. Then it uploads the model file and the manifest to
`gs://PROJECT_ID-models/adoption/SHA256/`, reads the two files back, checks them again, and tells
you the result. `SHA256` is the SHA-256 of the model file, thus each model has its own folder and
a failed upload never changes an earlier model. The next deploy gives the API the two files of
the folder of the committed manifest.

### 12e. Turn off the model or the key

To turn off the model, delete the two files of the model in the manifest on `main`. The command
reads the SHA-256 and the file name from that manifest, checks them (64 hex characters, and a
file name with no wildcard and no folder), and deletes only these two objects. Other
models in the bucket do not change. The next deploy then gives the API no model:

```sh
MANIFEST=$(curl -fsSL "https://raw.githubusercontent.com/$REPO/main/ml/models/adoption-manifest.json") \
  && read -r SHA FILE < <(printf '%s' "$MANIFEST" | python3 -c 'import json, re, sys; m = json.load(sys.stdin); sha, name = m["sha256"], m["file"]
ok = re.fullmatch("[0-9a-f]{64}", sha) and re.fullmatch(r"[A-Za-z0-9._-]+[.]weights[.]json", name)
sys.exit("The manifest is not valid. Nothing is deleted.") if not ok else print(sha, name)') \
  && gcloud storage rm "gs://$PROJECT_ID-models/adoption/$SHA/$FILE" \
    "gs://$PROJECT_ID-models/adoption/$SHA/adoption-manifest.json"
```

To stop the upload access, delete the keys of the upload account:

```sh
gcloud iam service-accounts keys list --iam-account="$UPLOAD_SA" --managed-by=user
gcloud iam service-accounts keys delete KEY_ID --iam-account="$UPLOAD_SA"
```

### 12f. Upload the cat-or-dog model

The suggestion of cat or dog in the new campaign form needs four files: `species-manifest.json`,
the weights file, the gate file and the DINOv2 small ONNX file (`ml/models/README.md`, "The cat or
dog model"). The weights file and the ONNX file are not in git. The factory uploads the four files to
the same bucket, with the same account and key. No new access is necessary. Do this step only when
12b gives "12b OK".

**Do not upload the model before Daniel approves 1 GiB for the API.** The upload is what turns on the
model and the memory in the next deploy (step 12g).

Notebook 06 makes the weights file and downloads the ONNX file. Then run the script from the repo
root, in the image of `ml/Dockerfile`. `GCP_UPLOAD_KEY` comes from the environment.
The script reads the project ID from the key, and stops when the value is not the JSON key of 12c:

```sh
docker build -t pawkind-ml ml
docker run --rm -v "$PWD":/w -w /w -e GCP_UPLOAD_KEY pawkind-ml \
  bash -c 'git config --global --add safe.directory /w && exec bash infra/upload-species-model.sh'
```

The `git config` command lets git in the container read the repo, which has a different owner.

The script uses the manifest of the last commit, not a local change of it. It does these checks,
and stops with a line that starts with `FAIL` when a check fails:

1. Before the upload, the SHA-256 of the weights file, the gate file and the ONNX file must agree
   with `sha256`, `gate.sha256` and `pretrained.sha256` of the manifest.
2. Before the upload, a request with no login for the bucket list and for each file must get 401
   or 403.
3. The script uploads the four files to `gs://PROJECT_ID-models/species/SHA256/`. `SHA256` is the
   SHA-256 of `species-manifest.json`, thus each manifest has its own folder and a failed upload
   never changes an earlier model.
4. After the upload, the script reads each file back and checks its SHA-256 again.
5. After the upload, a request with no login for each file must get 401 or 403.

The last line of a correct upload is `ok   upload done`. The script never prints the key.
`tests/deploy/upload-species-model.test.sh` tests it with a fake `gcloud` and a fake `curl`.

### 12g. What the deploy does with the cat-or-dog model

Each deploy runs `infra/species-model.sh` after `infra/adoption-model.sh`. No key and no repo variable
is necessary. The script reads the bucket with the account of the deploy, and does these checks:

1. The four files of 12f are in `gs://PROJECT_ID-models/species/SHA256/`. `SHA256` is the SHA-256 of
   `species-manifest.json` in the commit of the deploy.
2. A request with no login for the bucket list and for each file gets 401 or 403.

When the checks pass, the API gets the paths of the files on the read-only mount `/models`, and the
SHA-256 of the committed manifest. The adoption model uses the same mount. Each of the two models
also works alone.

With the model, the API also gets 1 GiB of memory (`API_MEMORY`). Without it, the API gets 512 MiB,
also after an earlier deploy with the model. The reason for 1 GiB: Cloud Run stops an API that uses
more memory than its limit. Each photo format has a limit of pixels that keeps the API below the two
memory limits (`MAX_MEGAPIXELS` in `services/api/app/photos/clean.py`): JPEG 25 million, PNG
35 million and WebP 13 million. A larger photo gets 413 before the API decodes it.

These are the measured values of the API image with the AI draft worker (B-205, 2026-12-29). Each row
is one upload of the largest permitted photo, and the last two rows are two uploads at the same time.
With the model, the API also reads photos of 4 million pixels for the suggestion at the same time.
Each value is the highest of two runs. With the model, two runs can be different by approximately
60 MiB, because the suggestion does not always come at the peak of the upload:

| Upload                                               | Million pixels | Peak, model off | Peak, model on |
| ---------------------------------------------------- | -------------- | --------------- | -------------- |
| Before the upload                                    |                | 202 MiB         | 417 MiB        |
| JPEG                                                 | 25             | 402 MiB         | 617 MiB        |
| JPEG, EXIF rotation                                  | 25             | 395 MiB         | 634 MiB        |
| JPEG, progressive                                    | 25             | 445 MiB         | 686 MiB        |
| JPEG, progressive, CMYK, EXIF rotation               | 25             | 497 MiB         | 772 MiB        |
| JPEG of a phone (4032 x 3024)                        | 12.2           | 302 MiB         | 582 MiB        |
| PNG                                                  | 35             | 477 MiB         | 761 MiB        |
| PNG with transparency                                | 35             | 477 MiB         | 759 MiB        |
| WebP                                                 | 13             | 404 MiB         | 675 MiB        |
| WebP without loss                                    | 13             | 406 MiB         | 630 MiB        |
| WebP with transparency                               | 13             | 474 MiB         | 756 MiB        |
| WebP with transparency, without loss                 | 13             | 480 MiB         | 740 MiB        |
| WebP, refused with 413                               | 40             | 212 MiB         | 490 MiB        |
| Two at the same time: PNG and WebP with transparency | 35 and 13      | 475 MiB         | 761 MiB        |
| Two at the same time: two JPEG, progressive, CMYK    | 25 and 25      | 497 MiB         | 780 MiB        |

Two large uploads at the same time need approximately the same memory as one: the API cleans one
photo at a time, and the second upload waits (`ONE_UPLOAD` in `services/api/app/photos/clean.py`).
The campaign photos, the photos of the shelter page and the evidence images use this lock together.
An upload that waits holds no database connection, thus the other pages answer. The highest peak is
15 MiB below 512 MiB with the model off, and 244 MiB below 1 GiB with the model on.

The values are the sum of the memory peaks of all processes in the container. They are a measurement
with no real limit. They do not include the memory of the bucket mount, or the uploaded files in `/tmp`.
Each photo of this measurement is max 5 MiB.

The maximum size of a request to the API is 6 MiB (`MAX_BODY_BYTES` in
`services/api/app/body_limit.py`), the same value as in the web app. A larger request gets 413. The API
puts an upload above 1 MiB in a temporary file in `/tmp`, and Cloud Run keeps `/tmp` in memory. Thus
these files use the memory of the API until the request ends. The risk that stays: many requests just
below 6 MiB at the same time can possibly use more memory than the API has.

To measure again, run these commands from the repo root. `MODELS` is a folder with the four files of
12f. The script uses the ports 11000 to 11013 (`--port` changes the first one) and takes
approximately one minute for each run:

```sh
docker build --build-context workflows=services/workflows -t pawkind-api services/api
docker network create photo-memory
docker run -d --name photo-memory-db --network photo-memory -e POSTGRES_HOST_AUTH_METHOD=trust \
  -e POSTGRES_DB=meas postgres:17-alpine
until docker exec photo-memory-db pg_isready -qh 127.0.0.1; do sleep 1; done
docker run --rm --network photo-memory \
  -e DATABASE_URL=postgresql+psycopg://postgres@photo-memory-db:5432/meas pawkind-api ./migrate-and-seed.sh
# The model off, and then the model on:
uv run --project services/api python tests/deploy/photo-memory.py pawkind-api \
  --postgres photo-memory-db --network photo-memory
uv run --project services/api python tests/deploy/photo-memory.py pawkind-api \
  --postgres photo-memory-db --network photo-memory --models "$MODELS"
docker rm -f -v photo-memory-db
docker network rm photo-memory
```

The cost: if the API handles requests all day and all night, the extra 512 MiB cost approximately
3 to 5 USD per month. This is an estimate, and the price for Singapore is not confirmed. Cloud
Run bills the memory while the API starts, handles requests and stops, thus the demo costs less.

When a file is not there, or when a request with no login gets a different answer, the deploy
continues. The API then gets no species settings, and the step "Find the cat-or-dog model" writes one
message in the GitHub run. The adoption model does not change.

When the API starts, it checks the SHA-256 of the manifest against the committed manifest, and the
SHA-256 of the other three files against the manifest. When a file is wrong or missing, the API
starts, logs one line that starts with `No species model`, and suggests no type.

`tests/deploy/species-model.test.sh` tests the script with a fake `gcloud` and a fake `curl`. To turn
off the model, delete the files in its folder in the bucket. The next deploy then gives the API no
cat-or-dog model.

## 13. The secret of the web app for the rate limits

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

The next green CI run of `main` deploys the secret. The deploy gives the API and the web app
version 1 of the secret, so that the two services always have the same value. Do not add a new
version: the deploy does not use it.

## 14. The e-mail alarms of the demo

You get an e-mail when the demo fails between two deploys, and when the cost comes near the budget. The
script `infra/monitoring.sh` makes the parts in Google Cloud Monitoring with your own Google login. It
uses no secret and no key, and the deploy account gets no new access.

| Part            | What it does                                                                            |
| --------------- | --------------------------------------------------------------------------------------- |
| E-mail channel  | sends the alarms to your address                                                        |
| Check of the API | opens `/health` of the API each 5 minutes from each of 3 regions of the world          |
| Check of the browse page | opens `/en` in the same way and looks for a campaign card, which comes from the database |
| Two alarms      | send an e-mail when a check fails from 2 or more regions for 6 minutes                  |
| Budget          | the budget of step 3 gets a clear name and also uses the channel. The script makes no budget |

One failed request or one slow start sends no e-mail. A real failure starts the alarm in approximately
6 to 11 minutes, and Google can need some more minutes to send the e-mail.

### 14a. Turn on the alarms

You need the Google login that did steps 1 to 3. Do these steps in this sequence, in Bash:

1. Go to a clone of the repo and get the newest `main`: `git checkout main && git pull`.
2. Install the beta commands of gcloud, because the e-mail channel needs them: `gcloud components install beta`.
   If gcloud says that the component manager is disabled, go to the next step.
3. Set the values. Use your own values, and do not write them in a file of the repo:

   ```sh
   gcloud auth login
   export PROJECT_ID=pawkind-staging-XXXX        # the project id of step 1
   export BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX   # from gcloud billing accounts list
   export ALERT_EMAIL=you@example.org            # the address that gets the alarms
   ```

4. Examine the free CPU credit of Cloud Run, because the checks use approximately 2.90 USD of it each month
   (step 14f). Google gives 4.32 USD of CPU credit per month to a billing account:
   - Open **Billing → Reports** in the Google Cloud console. Select the last full month, all the projects of the
     billing account and the service Cloud Run. Group the cost by **SKU**.
   - In the savings filter, select only the **Free tier** credits. Clear the other credits, for example promotions.
   - Add the values of the column **Other savings** in the CPU lines. Google shows them with a minus sign. Ignore the
     minus sign: a sum of -1.20 USD means that you use 1.20 USD of the credit. A subtotal of 0 does not show this,
     because Google already subtracted the savings.
   - If you expect more visitors this month than in the last month, use a larger sum.
   - If your account uses kronor, 1 USD is approximately 10.50 SEK. Then 1.70 USD below is approximately 18 SEK.
   - If the sum without the minus sign is 1.70 USD or less, 2.60 USD or more is left, and the alarms cost less than 1 USD per month.
   - If the sum without the minus sign is more than 1.70 USD, the alarms can cost up to approximately 3.50 USD per month. Decide first if you
     want them.
5. Run the script. The last line must be `ok   setup done`:

   ```sh
   bash infra/monitoring.sh setup
   ```

6. Do the drill of 14b one time.

When a step fails, the script stops with one line that starts with `FAIL` and tells what failed. Correct
the cause and run the same command again. A second run makes no duplicates. To use a new address, set
`ALERT_EMAIL` and run `setup` again. If the Monitoring API was off before, wait 2 minutes and run it again.

### 14b. Do a safe drill

The drill checks an address of the API that does not exist, with its own check and its own alarm. The demo and
the two real alarms do not change.

```sh
bash infra/monitoring.sh drill        # the e-mail comes in approximately 6 to 15 minutes
bash infra/monitoring.sh drill-stop   # run this after the e-mail came
```

The subject of the e-mail starts with `DRILL`. If no e-mail came after 20 minutes, look in the spam folder for
a mail of `alerting-noreply@google.com`. Then open **Monitoring → Alerting** in the Google Cloud console: an
incident there shows that the alarm works, and that only the e-mail address is wrong.

### 14c. What each e-mail means

| E-mail                                                       | What it means                                       | What you do first |
| ------------------------------------------------------------ | --------------------------------------------------- | ----------------- |
| `PawKind demo alarm: the API does not answer`                | `/health` of the API gives no correct answer        | Open the address in the e-mail. If you do not see `{"status":"ok"}`, send the e-mail to the factory. |
| `PawKind demo alarm: the browse page shows no campaigns`     | The page `/en` does not open or shows no campaign. When the first alarm did not come, the database is a possible cause. | Open the address in the e-mail. If you see no campaign, send the e-mail to the factory. |
| `DRILL: PawKind demo alarm: …`                               | A drill runs. The demo works.                       | Run `drill-stop`. |
| An e-mail of Google Cloud Billing about the budget `PawKind demo cost alarm (help: docs/deploy.md, step 14)` | The cost of this month passed 50 %, 90 % or 100 % of the budget | See the text below. |

Google sends a second e-mail when an alarm ends. Then you do not have to do more. If you stop the database with
"Stop staging" below, the alarm of the browse page is correct.

Google writes the text of the budget e-mail, and the script can change only the name of the budget. The e-mail
does not say that the demo failed, and Google does not stop the services. The cost data can be some hours late.

- **50 %**: open **Billing → Reports** and look at the date. After the middle of the month, this is usual. Before
  the middle of the month, send the e-mail to the factory.
- **90 %**: open **Billing → Reports**, group the cost by service, and send the largest service to the factory.
- **100 %**: decide if the demo must continue. To stop the largest fixed cost, use "Stop staging" below.

The billing administrators continue to get the budget e-mail. Thus you can get it two times.

### 14d. Examine that the budget uses the channel

This command shows the name of the budget and its channels:

```sh
gcloud billing budgets list --billing-account="$BILLING_ACCOUNT" \
  --format='table(displayName,notificationsRule.monitoringNotificationChannels.list())'
```

The line of `PawKind demo cost alarm` must show `projects/…/notificationChannels/…`. This command must show your
address for the channel with the same number:

```sh
gcloud beta monitoring channels list --project="$PROJECT_ID" --format='table(name,labels.email_address)'
```

You can also open **Billing → Budgets & alerts** in the console, select the budget, and look at **Manage
notifications**: the channel `PawKind demo alarms` is selected. You cannot send a test e-mail of the budget.

### 14e. Remove the alarms

This command deletes the two alarms, the two checks, a drill and the e-mail channel. The budget stays, and
its other channels do not change:

```sh
bash infra/monitoring.sh remove
```

### 14f. The cost of the alarms

The estimate is approximately 0.40 USD per month, when the three free credits of Cloud Run (CPU, memory and requests)
cover the checks. With only the CPU credit, it is approximately 0.65 USD. Without free credit, it is approximately
3.50 USD. The prices are those of 2026-12-29.

| Cost per month                  | Quantity                                              | Price before the free credit |
| ------------------------------- | ----------------------------------------------------- | ---------------------------- |
| Uptime checks                   | 52,560 of 1,000,000 free requests                     | 0 USD                        |
| Alarms and e-mails              | Google does not charge for alarms on uptime checks    | 0 USD                        |
| Data of the browse page         | 26,280 times 124 kB, thus 3.0 GiB at 0.12 USD         | 0.36 USD                     |
| Cloud Run CPU, the two services | 85,600 vCPU-seconds at 0.0000336 USD (Singapore)      | 2.88 USD                     |
| Cloud Run memory                | 66,800 GiB-seconds at 0.0000035 USD (Singapore)       | 0.23 USD                     |
| Cloud Run requests              | 105,120 at 0.40 USD per million                       | 0.04 USD                     |

The CPU time uses measurements of the live demo with 25 requests of each address: `/en` 1.2 seconds and `/health`
0.4 seconds, with the network time. The API works for the full time of `/en`, because the page reads it two times. A slow start took 8 to 9
seconds. The estimate has 10 slow starts per day, each with 20 seconds for each service, also for the stop. The web app
has 512 MiB and the API has 1 GiB.

The free credit of a billing account is 4.32 USD for CPU, 0.90 USD for memory and 0.80 USD for requests per month.
Google gives each credit only for its own part. The checks use approximately two thirds of the CPU credit. The total
stays below 1 USD when 2.60 USD of the **CPU** credit is left for the checks, also without the two other credits. If
other projects or many visitors use the CPU credit, the checks cost more.

`tests/deploy/monitoring-test.py` tests the script with a fake `gcloud`.

## What each deploy does

1. Builds the two images of the tested commit and pushes them to Artifact Registry. The API image
   also has the AI draft worker of `services/workflows` (`services/api/start.sh` starts both).
2. Runs the job `pawkind-migrate` (`migrate-and-seed.sh`): the newest schema and the demo fixtures.
3. Deploys `pawkind-api` (the API and the worker, with the same database), then `pawkind-web` with
   `API_URL` set to the API. The worker gets `GEMINI_API_KEY` from the secret `gemini-api-key` only
   when the repo variable `GEMINI_SECRET_EXISTS` is `true` (step 11). The API and the web app get
   `WEB_SERVER_PROOF` from version 1 of the secret `pawkind-web-server-proof` only when the repo variable
   `WEB_SERVER_PROOF_EXISTS` is `true` (step 13).
   The API gets the adoption model from the private bucket only when the two files of step 12 are
   there and private (`infra/adoption-model.sh`). Else it gets no model and shows no label.
   The API gets the cat-or-dog model only when the four files of step 12f are there and private
   (`infra/species-model.sh`, step 12g). Else it suggests no type.
4. Runs `infra/smoke-check.sh`. The script only reads pages. The workflow fails when a check fails, and
   the last line of the script gives the address and the missing part. The script checks:
   - `GET /health` of the API.
   - The English browse page (`/en`): campaigns, the Demo label, the simulation notice, and each CSS,
     JavaScript and image file of the page.
   - The Malay browse page (`/ms`): a campaign card and the Malay simulation notice.
   - The page of the first campaign on `/en`: the link to its donation page.
   - The donation page of the same campaign: the amount field and the link to the campaign.
   - The demo shelter (`/en/shelters/demo`): the donations from the API.
   - The demo moderator (`/en/moderation/demo`): an item in the review queue.
   - The sponsor page (`/en/sponsors`): the list of campaigns.
5. Makes the release tag on GitHub, only after the smoke check passed. The next section tells more.

Cloud Run gets the database password (`PGPASSWORD`), the model key (`GEMINI_API_KEY`) and the
proxy secret (`WEB_SERVER_PROOF`) only from Secret Manager. The workflow never reads them.

The API service has no extra paid CPU (request-based billing, 0–1 instance). Cloud Run then
gives the container CPU only while it handles a request. Thus the draft requests of the editor
wait (max 3 s) while the worker does the job, and a new draft shows in a few seconds. The API has
max 1 instance, so that the draft requests go to the instance of the worker that has the job.

## The daily purge

The job `purge` of `.github/workflows/deploy.yml` deletes the visit events that are older than 30 days
([event-log.md](event-log.md)). It runs one time each day at 19:17 UTC, which is 03:17 in Malaysia. It needs no
deploy and no visitor. The job does these steps:

1. It checks the three repo variables of step 9. When one is not set, it gives the notice "Daily purge skipped", and
   it does not fail.
2. It logs in as `pawkind-deployer`, as the deploy does. The Google login accepts only the file `deploy.yml` on
   `main`, thus the schedule is in this file.
3. It finds the image of the `pawkind-api` revision that gets the traffic.
4. It updates and starts the Cloud Run job `pawkind-purge` with this image. The first run makes the Cloud Run job.
   The command is only `python -m app.events.purge`. It runs no migration, loads no demo data and deploys no service.
5. It waits for the result. When a step fails, the run on GitHub fails.

The daily run has its own concurrency group. Thus it does not cancel or replace a deploy that waits. GitHub can start
a scheduled run late, and can drop it when the load is high. The next daily run then also deletes the events of the
missed day. Each deploy also deletes the old events (`migrate-and-seed.sh`).

### See a failed daily run

Open **Actions → Deploy staging** on GitHub, and select the event `schedule` in the filter **Event**. A failed run has
a red mark. Open the run and the job `purge` to see the step that failed and its error. This command shows the same list:

```sh
gh run list --repo DanielBlomma/pawkind --workflow deploy.yml --event schedule
```

GitHub sends the notifications of a scheduled workflow to one person only: the person who last changed the `cron` line.
When a person disables and then enables the workflow, GitHub sends them to that person
([GitHub: notifications](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs)).
To get an e-mail or a web notification about a failed run, do these two steps:

1. Watch the repo on GitHub. Open <https://github.com/settings/notifications>, and find **Actions** in the part
   **System**. In its menu, select **Email** or **On GitHub**. You can also select **Only notify for failed
   workflows**. Then select **Save**
   ([GitHub: the settings](https://docs.github.com/en/subscriptions-and-notifications/how-tos/managing-github-actions-notifications)).
2. Make yourself the person that gets the notifications. Run these two commands with your own GitHub login, when no CI
   run and no deploy runs. They change only the person, not the settings of step 1:

   ```sh
   gh workflow disable deploy.yml --repo DanielBlomma/pawkind
   gh workflow enable deploy.yml --repo DanielBlomma/pawkind
   ```

### Start the daily run again

1. Read the error, and correct the cause. When Cloud SQL is stopped ("Stop staging" below), the daily run fails until
   you start it.
2. Open the failed run and select **Re-run jobs → Re-run failed jobs**. GitHub permits this for 30 days after the run.

To delete the old events when no run failed, open the newest daily run and select **Re-run all jobs**. A second run is
safe, because it deletes only the events that are older than 30 days at that time.

### GitHub can stop the schedule after 60 days

In a public repo, GitHub automatically disables a scheduled workflow after 60 days with no activity in the repo
([GitHub: disable and enable a workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)).
The GitHub documents do not say which activity counts. GitHub disables the complete workflow. Thus the deploy
also stops, and no run fails to show it. When the repo had no commit for some weeks, examine the state:

```sh
gh workflow list --all --repo DanielBlomma/pawkind
```

When the state of **Deploy staging** is `disabled_inactivity`, open **Actions → Deploy staging** and select
**Enable workflow**, or run the `gh workflow enable` command above. Then start the newest daily run again. If that run
is older than 30 days, wait for the next daily run.

`tests/deploy/purge-steps.py` tests the job with a fake `gcloud`.

## The release tags

The name of a release tag is `release-` and the UTC time of the deploy, for example
`release-20270115-093000`. Thus the names sort in the sequence of the releases. The tag points to the
commit that the workflow deployed. The workflow never moves or deletes a tag. A second deploy of the
same commit keeps its first tag. A deploy that is skipped or that fails makes no new tag.

To find the newest release tag, run these commands in a clone of the repo. They show the tag and its commit:

```sh
git fetch --tags origin
TAG=$(git tag --list 'release-*' --sort=-refname | head -n 1)
echo "$TAG" && git rev-list -n 1 "$TAG"
```

To see the tag of one deploy, open its run of **Deploy staging**. The summary of the job `release` shows
the tag, the commit and the staging address. A run that skipped the deploy has no job summary.

Each image in Artifact Registry has the full SHA of its commit as its tag. To compare the release tag with
the images that run on Cloud Run, set `PROJECT_ID` as in step 1. Then run these commands in Bash after the commands
above. They use `docker` and `jq`. For each revision that gets traffic, they look for the digest of its image
in the release image. The image of a release can be an index with more than one digest, and Cloud Run
shows only the digest of the part that it runs. Thus the commands look in the list of all the digests:

```bash
SHA=$(git rev-list -n 1 "$TAG")
REGION=asia-southeast1
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet
for app in web api; do
  release=$(docker buildx imagetools inspect "$REGION-docker.pkg.dev/$PROJECT_ID/pawkind/$app:$SHA") || continue
  for revision in $(gcloud run services describe "pawkind-$app" --project "$PROJECT_ID" --region "$REGION" \
    --format json | jq -r '.status.traffic[] | select(.percent > 0) | .revisionName'); do
    running=$(gcloud run revisions describe "$revision" --project "$PROJECT_ID" --region "$REGION" \
      --format 'value(status.imageDigest)')
    case $running in
      *@sha256:*) if grep -q -F "${running##*@}" <<< "$release"; then echo "$revision runs $TAG"
        else echo "$revision does not run $TAG: $running"; fi ;;
      *) echo "Cloud Run gave no digest for $revision" ;;
    esac
  done
done
```

When a revision does not run the release, look at the last run of **Deploy staging** that did a deploy:

- The job `deploy` is not done: wait, and compare again.
- The job `deploy` failed: staging can run a version that did not pass the smoke check. The failed deploy
  makes no new tag. Correct the fault and deploy again.
- The job `release` failed: the job could not look for the tag or could not make it. The log of the job shows the error of GitHub.
  Select **Re-run failed jobs** to try again. One possible cause of HTTP 403 is a change of a workflow file on
  `main` during the deploy. GitHub then refuses the tag each time, and the deploy of the newer commit makes
  its own tag.

## Stop staging

To stop the costs of Cloud SQL, stop the instance. The web app then shows its error state.

```sh
gcloud sql instances patch pawkind-staging --activation-policy=NEVER    # stop
gcloud sql instances patch pawkind-staging --activation-policy=ALWAYS   # start again
```

To delete all of staging, delete the project with `gcloud projects delete "$PROJECT_ID"`.
