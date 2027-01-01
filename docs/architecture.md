# Architecture

This document tells which parts PawKind has and how they work together. It is for a developer or a
judge who sees the code for the first time. Each section has links to the details. To start the app
on your computer, follow [Local setup](../README.md#local-setup).

## Overview

PawKind is a fundraising web app for animal shelters. A shelter makes a campaign for one cat or dog,
a moderator approves it, and donors give a simulated donation. No real money moves. The demo data also has
campaigns that are public from the start.

PawKind has three programs. The web app makes the pages. The API keeps the data and checks the access.
The worker does the slow jobs, for example the AI drafts and the translations. The API and the worker
share one PostgreSQL database. The web app does not connect to it.

```mermaid
flowchart LR
  browser["Browser"] -->|pages and forms| web["Web app<br/>apps/web<br/>Next.js"]
  web -->|"HTTP, JSON"| api
  subgraph image["API image: one container"]
    api["API<br/>services/api<br/>FastAPI"]
    worker["Worker<br/>services/workflows"]
  end
  api -->|"data and new jobs"| db[("PostgreSQL 16")]
  worker -->|"takes jobs, saves results"| db
  api --> files[("Photos and<br/>evidence files")]
  models[("Private model files<br/>optional")] -->|"read at the start"| api
  worker -->|optional| gemini["Google Gemini API"]
```

These rules apply in all parts:

- In the app, the browser sends its requests to the web server. The web server calls the API for the browser.
- A new campaign of a shelter becomes public only after a moderator approves it.
- A model only helps a person. It never publishes, hides, rejects or moves a campaign, and it never
  stops a donation.
- Each model is optional. When its file or its key is missing, the app works without it.

## The web app

Folder: [`apps/web`](../apps/web). It uses Next.js (App Router), TypeScript and the shared
components of [`packages/design-system`](../packages/design-system/README.md).

**Pages.** The pages are in `apps/web/app/[locale]`:

| Group | Address after the language | What it shows |
| --- | --- | --- |
| Discover | `/` | The public campaigns, with the search, the filters and a map of the shelters |
| Campaign and donation | `/campaigns/…` | The campaign, the three donation steps and the sponsor page of an animal |
| Public shelter page | `/shelter/…` | An approved shelter, its team and its campaigns |
| My animals | `/my-animals` | The donations and the followed animals of a donor account |
| For shelters | `/shelters/…` | Sign-up, login, dashboard, new campaign, draft editor and the demo shelter |
| For sponsors | `/sponsors/…` | The choice of campaigns, the review, the confirmation and the dashboard |
| Moderation | `/moderation/…` | The review queue, the decision history and the demo queue |
| AI and approval history | `/provenance/…` | The state of the AI draft job, the approvals and the decisions of one campaign, for its shelter and the moderator |
| Help and settings | `/help`, `/settings` | The explanations and the accessibility settings |

**Languages.** The app has English (`en`) and Bahasa Melayu (`ms`). The language is the first part
of each page address, for example `/ms/help`. The fixed texts are in `apps/web/messages/en.json` and
`ms.json`. A text of a shelter comes from the API in the two languages. When it has no translation,
the page shows the original text.

**Data from the API.** The web server reads the address of the API from `API_URL`. It uses three
ways, and each of them sends the session cookie when the API needs it:

- A page reads its data on the server when a person opens it.
- A form calls a server action, for example `apps/web/lib/recordDonation.ts`.
- Files, visit events and some other browser requests go through the route handlers in
  `apps/web/app/api`.

**Data that stays in the browser.** The demo shelter and the demo moderator need no login. The dashboard of
the demo shelter shows two groups of campaigns:

- The fixed demo campaigns. Their cards come from data in `apps/web/lib`, and their donations and Share kit
  come from the API.
- The new campaigns that a person makes in the demo. They stay in the demo store of the browser, with the
  updates and the decisions, and never go into the database. They have no Share kit.

The new campaign form of the demo asks the API for the suggestion of cat or dog. A shelter that waits for
its approval keeps its new campaigns in the browser tab. The receipt of a donation also stays in the
browser tab.

## The API

Folder: [`services/api`](../services/api). It uses Python 3.12, FastAPI and SQLAlchemy.
`services/api/app/main.py` connects all the parts. The most important folders in `services/api/app`:

| Folder | Job |
| --- | --- |
| `campaigns`, `shelter_pages` | The public campaigns and shelter pages, and the edit of a shelter page |
| `donations`, `sponsorships`, `donors` | The simulated payments and the donor accounts |
| `auth` | The accounts, the login session and the access to one shelter |
| `shelter_campaigns` | The drafts, revisions, updates and Share kit of a shelter |
| `photos`, `evidence` | The uploaded files, in a local folder or a Cloud Storage bucket |
| `moderation`, `provenance` | The review queue, the decisions, the reports and the approval history |
| `adoption`, `bot`, `species`, `events` | The three models of the API, and the anonymous visit events |
| `db`, `seed` | The database models and the demo data |

**Database.** The API keeps its data in PostgreSQL 16. The Alembic migrations in
`services/api/migrations` make the schema, also the job table of the worker. The main records of a
shelter, such as campaigns and audit events, have a `shelter_id`. The reason of a decision has a link to
its audit event. A test fails when a shelter endpoint has no check of its isolation.

**Roles.** The API checks the access to private data and actions. The public endpoints need no login.

| Role | Login | Can do |
| --- | --- | --- |
| Donor or sponsor | No | Read public data, give a simulated donation or sponsorship, report a campaign |
| Donor account | Optional | Also keep the donations and follow animals in the account |
| Shelter member | Yes | Work with the data of its own shelter. It can change data only when a moderator approved the shelter |
| Moderator | Yes | Approve or reject shelters and campaigns |

All persons without login can also read the demo shelter `paws-haven-kl`. The list of all endpoints and
roles is in [authz.md](authz.md).

**Simulated payments.** A donation is one row with an amount, a simulated method (DuitNow QR or card)
and a link to the campaign. The API has no payment provider and accepts no card data. The raised
amount of a campaign is always the sum of its donation rows. A sponsorship splits one amount over the
selected campaigns, and it does not change the raised amounts.

**Protection.** The API limits the number of requests from one address on the login, the public forms and
the shelter editor. Above a limit, it gives the status 429. It uses the address of the browser only when it
accepts the proof of the web server. Else it uses the address of the direct caller. See [abuse-controls.md](abuse-controls.md).

## The workflows

Folder: [`services/workflows`](../services/workflows). The worker is a Python program with no address of
its own. It uses the database models of the API.

**The job queue** is the PostgreSQL table `workflow_runs`. There is no Redis.

1. The API adds a job in the table. A key prevents a second job for the same work of the same shelter.
2. The worker takes the ready job with the earliest scheduled time and gets a lease of 1 minute. When the
   scheduled times are equal, the older job is first.
3. The worker saves the result and the end state in the same table. When a worker stops, a different
   worker continues the job after the lease ends.
4. A job that fails can run again before its deadline, when it has tries left. The four jobs below start
   with three tries. "Try again" in the Share kit gives a failed job three more tries.
5. A bad answer of the model is not a failed job. The job then ends with the safe result in the table below.

**The jobs.** Each job can call only the tools on its list in the code. The only tool of these four jobs
is the call to the model, and no text of a shelter can select a tool.

| Job | It starts when | What the model does | When the model gives no good answer |
| --- | --- | --- | --- |
| Campaign draft | A member opens a new draft | Selects one of the fixed templates | The standard template |
| Share kit | The API gets the first permitted request for the Share kit of a published campaign | Selects one fixed template for each network | The standard templates |
| Campaign translation | A member sends a campaign to the moderator | Translates the title, the story and the need | Only the original text |
| Shelter text translation | A member saves a new about text that is not empty, adds a team card, or changes its role or text | Translates the about text, or the role and the text of the card. The name of the person does not go to the model | Only the original text |

**AI drafts and share texts.** The model does not write these texts. Code puts the facts of the shelter
into the selected template, so a text cannot have an invented fact. The Share kit has six texts:
Facebook, Instagram and TikTok, each in the two languages. The shelter copies them. PawKind posts
nothing. A member can open the Share kit for the published campaigns of its shelter. With no login,
the demo shelter has it only for its published seed campaigns.

**Translations.** Here the model writes text, so two checks follow:

1. Rules in the code compare the translation with the original: the numbers, places, names, days,
   months, medical facts and negations.
2. A second call to the model checks the meaning and the language.

The worker saves the translation only when the two checks pass. The rules are strict, so they also
refuse some good translations. The moderator sees if a campaign has a translation, and cannot approve
it while the translation job is in progress.

The model is Google Gemini. The worker calls it only when `GEMINI_API_KEY` is set. The details are in
[services/workflows/README.md](../services/workflows/README.md).

## The models

The notebooks in [`ml/notebooks`](../ml/notebooks/README.md) train four models. The folder
[`ml/models`](../ml/models/README.md) has a manifest for each model, with its version, its SHA-256
and its test results. The models of the API run in the API process, not in the worker.

| Model | What it does | Where it runs | Without its file |
| --- | --- | --- | --- |
| Photo model | Predicts a photo score. The training of the adoption-wait model uses this score | Only in the notebooks. The app does not use it | The app does not change. It always shows the same fixed [photo tips](photo-tips.md) |
| Adoption-wait model | Predicts a long wait for an adoption, for the label "Needs extra help" | API | No campaign gets the label |
| Bot model | Flags a visit that looks like a bot, for the moderator | API | The review queue shows no flagged visits |
| Cat or dog model | Suggests the type of animal for a photo in the new campaign form. A second small model, the gate, stops the suggestion when it finds no cat or dog in the photo. The shelter can still select the type | API | No suggestion. The shelter selects the type |

The API reads the files one time, when it starts. It uses a model only when the SHA-256 of the file
agrees with the manifest. Else it writes one line in the log and continues.

The file of the bot model is in git and in the API image, because its training data is synthetic. The
weights files of the three other models are private and not in git. The reason is that the competition data
trained them. [competition.md](competition.md) has the rules for that data. [licenses.md](licenses.md) has the
source and the license of each dataset, model and asset.

## The deploy

**CI.** [`ci.yml`](../.github/workflows/ci.yml) runs on each pull request and on each push to `main`.
Four of its eight jobs check the web app, the API, the workflows and the ML code. The other four check the
dependencies, the secrets, the database backup and the private model files. The CI does not run the browser tests in `tests/e2e`.

**Images.** The app has two container images:

- The web image has the web app ([`apps/web/Dockerfile`](../apps/web/Dockerfile)).
- The API image has the API and the worker ([`services/api/Dockerfile`](../services/api/Dockerfile)).
  `services/api/start.sh` starts the two programs in one container.

**Staging.** After a green CI run of a push to `main`,
[`deploy.yml`](../.github/workflows/deploy.yml) deploys the newest commit to Google Cloud:

1. It builds the two images. It stops when an image or the git history has a private model file.
2. It runs a Cloud Run job that updates the database schema, loads the demo data and deletes old visit
   events.
3. It looks for the adoption-wait model and the cat or dog model in the private bucket. The API gets a
   model only when all its files are there and a request with no login is refused. A missing model does not
   stop the deploy.
4. It deploys the API and then the web app to Cloud Run. The database is Cloud SQL, the uploaded files are
   in a Cloud Storage bucket, and the secrets come from Secret Manager.
5. It runs the smoke check, [`infra/smoke-check.sh`](../infra/smoke-check.sh). The check reads the health
   address of the API, then the Discover page with its campaigns, styles, scripts and pictures. Then it
   reads the Malay Discover page, one campaign page and its donation page, the demo shelter, the demo
   moderator and the sponsor page. The workflow fails when the check fails.
6. A separate job makes a release tag on GitHub, for example `release-20270115-093000`. The tag points to the
   deployed commit. Only this job can write to the repo, and it has no access to Google Cloud.

On Cloud Run, the container of the API and the worker has processor time only during a request. Thus the
API waits up to 3 seconds for a new job before it answers, and the worker can do the job in that time.
The setup, the costs and the model bucket are in [deploy.md](deploy.md).

## The path of one donation

1. The donor opens a campaign. The web app gets it from the API, which gives only published campaigns.
2. The donor selects an amount from RM 5 to RM 10,000, then checks it and selects a simulated method. No
   login is necessary.
3. The donor confirms. The browser makes a random key for this donation, and the web server sends the
   donation with the key to the API.
4. The API checks the amount, the rate limit and the campaign. Then it adds one donation row. When the same
   request comes again, the key prevents a second row, and the API gives the same receipt.
5. The API answers with a receipt that has `"simulated": true`. The browser tab keeps the receipt and shows
   it.
6. After the answer, the API tries to record an anonymous visit event for the bot model. It does this only for
   a new donation with a valid visit session. An error there does not change the donation. See [event-log.md](event-log.md).
7. The raised amount of the campaign is now higher on each page that reads it.
8. The donor can make an account and put the receipt into it. With a login before the donation, the
   donation goes into the account at once.

## The path of one campaign

This is the path for a member of an approved shelter. The demo shelter and the demo moderator show the
review steps, but the result stays in the browser. A demo approval does not make a campaign public. The demo
calls no AI for the draft or the translation.

1. The member adds a photo, the facts and an evidence file. The API can suggest cat or dog for the photo.
2. The API saves a draft campaign with the text of the standard template. The editor then uploads the photo
   and the evidence file.
3. The editor asks for the AI draft, and the worker makes it. The member can change the text. Each save is a
   new revision.
4. The member checks the preview and pushes "Approve and publish". The campaign is not public yet. The API
   sets it to "in review" and adds the translation job. A campaign with no story, photo or place of the
   shelter stays a draft.
5. The worker translates the text and checks the translation.
6. The moderator sees the campaign in the review queue, with the evidence, the translation and possible
   duplicates. The moderator selects the type of help and approves, or rejects with a reason.
7. After the approval, the campaign is published. Discover shows it, and donors can give.
8. The member can open the Share kit of the campaign. Each person can report the campaign, and a reported
   campaign goes back to the queue but stays public until the moderator decides.

The API keeps each approval and each decision in an audit table. The page "AI and approval history" shows
them to the shelter and the moderator. It also shows the state of the AI draft job, and the name of the model
when a model was called.

## What is simulated, and what the MVP does not have

**Simulated:**

- All donations and sponsorships. The DuitNow QR code is a demo code.
- The seed shelters, animals, campaigns and donations. They are invented, and the app shows the label
  "Demo".
- The demo shelter and the demo moderator, which need no login.
- The training data of the bot model.

**Not in the MVP:**

- Real payments, card data, accounting and tax receipts.
- Apps for iOS or Android.
- AI that acts alone, and automatic decisions about fraud. A moderator approves each new campaign of a
  shelter.
- A connection to social networks, and emails to users.
- Animals other than cats and dogs.
- Recurring sponsorship, voice capture, bulk campaigns and employee matching.
- The button "Write update" for a new campaign of a shelter. The API accepts updates for each published
  campaign, but the web app shows the button only for the demo campaigns.

## The plan for real money

This is a plan for a later version. No part of it is built, and the MVP moves no real money. The product owner
decided it on 31 December 2026:

- **Gifts:** the full gift of a donor goes directly to the shelter. PawKind keeps no part of it.
- **Running cost:** company sponsors pay the running cost of PawKind.

## More details

| Topic | Document |
| --- | --- |
| Setup, tests and container images | [README.md](../README.md) |
| Roles, endpoints and login | [authz.md](authz.md) |
| Job queue, AI jobs and translation checks | [services/workflows/README.md](../services/workflows/README.md) |
| Sources and licenses of the data, the models and the assets | [licenses.md](licenses.md) |
| Model files and settings | [ml/models/README.md](../ml/models/README.md) |
| Notebooks and training | [ml/notebooks/README.md](../ml/notebooks/README.md) |
| Staging on Google Cloud | [deploy.md](deploy.md) |
| Rate limits and duplicates | [abuse-controls.md](abuse-controls.md) |
| Visit events and privacy | [event-log.md](event-log.md) |
| Security review | [security-review.md](security-review.md) |
| Users and their journeys | [personas.md](personas.md) |
