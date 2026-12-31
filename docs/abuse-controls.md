# Abuse controls

PawKind has no real money and no automatic rejection (#2107). The controls below slow down abuse.
They never decide about a campaign: only the moderator rejects (B-26).

## Rate limits (B-33)

The API limits the requests of one client on the endpoints that need no login, and on the
endpoints of the shelter editor that receive the photo, the evidence or the AI draft data. All
limits are in `LIMITS` in `services/api/app/rate_limit.py`. A request above a limit gets `429 Too Many Requests`
with a `Retry-After` header (seconds) and changes no data. The web app then shows "Too many …
Wait, and try again later." in the form, as an alert that a screen reader announces.

| Limit         | Endpoint                          | Count | Window     | Reason |
| ------------- | --------------------------------- | ----- | ---------- | ------ |
| `login`       | `POST /auth/login`, per address   | 30    | 15 minutes | Stops one client that tries many emails. A shelter member logs in some times a day. |
| `login_email` | `POST /auth/login`, per email     | 10    | 15 minutes | Stops many password tries for one account from many addresses. A person who forgot the password stops before 10 tries. |
| `signup`      | `POST /auth/signup`, per address  | 10    | 1 hour     | Stops a script that makes many shelter accounts for the review queue. A shelter signs up one time. |
| `donation`    | `POST /donations`, per address    | 60    | 10 minutes | Stops a script that adds false progress to a campaign (B-21). A donor gives one or two times. |
| `report`      | `POST /campaigns/{id}/reports`, per address | 20 | 1 hour | Stops a flood of reports in the review queue. A user reports one or two campaigns. |
| `sponsorship` | `POST /sponsorships`, per address | 30 | 1 hour | Stops a script that adds many simulated sponsorship records (SR-02). Each record can have up to 50 campaigns, so one address adds at most 1,500 campaign entries in one hour. A sponsor confirms one or two sponsorships in a visit. |
| `event`       | `POST /events`, per address       | 600 | 1 hour     | Stops a script that fills the database with visit events (SR-03). One address adds at most 600 events in each fixed one-hour window. A visitor makes some tens of clicks and shares in a visit, so 600 also covers many visitors behind one shared mobile address. The web route `/api/events` still gives 204 to the browser, so a refused event is lost and the visitor sees nothing. The B-72 e2e bots send 12 clicks. |
| `species_suggestion` | `POST /species/suggestion` (B-144), per address | 60 | 1 hour | Each request decodes a photo of up to 4 million pixels and runs the cat or dog model. A shelter adds one photo to one to three campaigns in a day. The new campaign form shows no suggestion after a 429, and the shelter selects the type. The count is before the photo is read, thus a 413, 415 or 422 for the file keeps its count. A 422 of the request validation (for example no file) adds no count. |

### The shelter editor (B-33 T3)

These endpoints need a login, except the draft read and the Share kit of the demo shelter. Each request counts
two times: per address in the limit `<name>`, and per logged-in member (the email) in the limit
`<name>_member`. The address count is higher, because members of more than one shelter can share
one address. The demo shelter reads without login, so it counts only per address. A request that
gets 401 or 403, or a 422 of the request validation before the rate check, adds no count. The photo
upload and the evidence upload are different, see below.

| Limit            | Endpoint | Per address | Per member | Window | Reason |
| ---------------- | -------- | ----------- | ---------- | ------ | ------ |
| `campaign_new`   | `POST /shelters/{id}/campaigns` | 30 | 10 | 1 hour | The new campaign has the photo hash and the evidence data. A shelter makes one to three campaigns in a day. |
| `campaign_revision` | `POST …/campaigns/{id}/revisions` | 1,800 | 600 | 1 hour | The editor saves a revision automatically after each pause of 1 s in the typing, with a changed text (B-180). 600 is one save each 6 s for a full hour. Each revision is only text. |
| `campaign_write` | `POST …/campaigns/{id}/updates` | 180 | 60 | 1 hour | A shelter writes some updates in a day. |
| `draft_start`    | `POST …/campaigns/{id}/draft` | 30 | 10 | 1 hour | Each start can add one AI draft job, and each Gemini call costs money. |
| `draft_read`     | `GET …/campaigns/{id}/draft` | 360 | 120 | 1 hour | One editor visit reads the draft max about 7 times (30 s deadline, a 3 s wait and a 2 s pause). Each read can hold an API thread for 3 s. |
| `share_kit`      | `GET …/campaigns/{id}/share-kit` | 360 | 120 | 1 hour | The same reads as a draft. Only the first call of a campaign adds a job. |
| `share_kit_retry` | `GET …/campaigns/{id}/share-kit?retry=true` | 30 | 10 | 1 hour | Each try again can run a failed job again, and each run can call Gemini. |
| `photo_upload`   | `POST …/campaigns/{id}/photos` (B-23) | 60 | 20 | 1 hour | Each upload decodes an image of up to 25 (JPEG), 35 (PNG) or 13 (WebP) million pixels and adds a file to the bucket. A shelter adds some photos to a few campaigns in a day. |
| `evidence_upload` | `PUT …/campaigns/{id}/evidence` (B-156) | 60 | 20 | 1 hour | Each upload decodes an image as a photo upload does, or reads the structure of a PDF of up to 5 MB. A campaign has one file, and a shelter makes one to three campaigns in a day. |

The cost of the AI drafts: each member can start up to 10 draft jobs in each fixed one-hour
window, and each job can make up to three Gemini calls (`MAX_ATTEMPTS`). A campaign has only one
draft job, so a second start of the same campaign makes no new job.

The web app shows "Too many … Wait, and try again later." as an alert (`role="alert"`) in en and
ms: in the new campaign form (step 2), in the draft editor (send), above the AI draft
(the template draft stays, and the shelter can edit it) and in the update form. The typed text
stays in the form. A refused automatic save shows the short error of the save status in place of the alert, and the
text stays in the editor and in the tab.

The photo upload and the evidence upload count before the API reads the file, so a refused upload
decodes nothing. The validation of the file comes after the rate check, thus an upload that gets 413, 415 or 422
for its file (too large, a wrong type or not a valid file) keeps its count. A request that gets
401, 403 or 404, or a 422 of the request validation (for example no file), adds no count.

The counts per address are high, because a mobile network in Malaysia can give one address to
many users (carrier-grade NAT). A login counts in both login limits, and the wait of a refused
request is the longest wait of the full limits. A refused request adds no count. A request with
a body that is not valid (422) does not count.

### How the API counts

- Each limit counts in a fixed window: the first request starts the window, and the count starts
  again when the window ends. The API reads the time after it has the lock of each count, so a
  request that waited for a lock sees the end of the window.
- The counts are in the PostgreSQL table `rate_limit_counts`, so a restart or a second instance of
  the API keeps them. The table keeps only a SHA-256 of the limit name and the address or the
  email, never the address or the email. Each accepted request deletes up to 100 expired rows.
- An IPv6 client is its /64 network, because one device can use each address of its /64.
  An IPv4 address in the IPv6-mapped form (`::ffff:203.0.113.1`) is its IPv4 address.
- `RATE_LIMIT_FACTOR` (default 1) multiplies each count. The e2e run sets 1000
  (`tests/e2e/limits.ts`), because all its requests come from 127.0.0.1. The API tests set low
  limits with `tests/api/limits.py`.

### The address of the client

The browser never calls the API. The web app calls the API from the server, with the server
actions `logIn`, `signUp` (`lib/authPost.ts`), `recordDonation`, `recordSponsorship` and `reportCampaign`, the
route `app/api/events/route.ts` of the visit events, and the editor actions in `lib/ownPost.ts`, `lib/ownDraftActions.ts` and `lib/ownUpdateActions.ts`. Without help,
the API sees the address of the web server for each user. Thus:

1. The web server takes the address of the browser from the last `X-Forwarded-For` entry
   (`apps/web/lib/clientHeaders.ts`). On Cloud Run, the Google front end adds this entry; a client
   can write only the entries before it. `next start` sets the header when it is missing.
2. The web server sends `X-Client-Address` and `X-Web-Server-Proof` to the API.
3. The API accepts `X-Client-Address` only when `X-Web-Server-Proof` is equal to its environment
   variable `WEB_SERVER_PROOF`. Else it uses the address of the direct client: on Cloud Run
   (`K_SERVICE` is set) the last `X-Forwarded-For` entry, elsewhere the socket address.

The API compares the value in constant time (`hmac.compare_digest`). No log, error or answer
shows the value. The tests and the e2e run make a new random value at each run.

### Staging before and after step 13

Both Cloud Run services get `WEB_SERVER_PROOF` from version 1 of the Secret Manager secret
`pawkind-web-server-proof` (`docs/deploy.md`, step 13), only when the repo variable
`WEB_SERVER_PROOF_EXISTS` is `true`.

- Before step 13: the deploy works as before and does not fail. The API has no value, so it
  ignores each `X-Client-Address` header. It counts all users of the web app as one client (the
  address of the web server). All users then share each limit, for example 60 donations in
  10 minutes for all users together. A direct client of the API still has its own count.
- After step 13 and the next deploy: the API counts each user of the web app with the address of
  that user.

Locally, without the value, all requests come from one address.

### The check of the two addresses (SR-01)

`infra/rate-limit-check.sh` shows if the API counts each user of the web app apart. It uses the limit
`species_suggestion` (60 requests in 1 hour) and sends a very small file that is not an image. The API counts
each request and then refuses the file. The check needs no login, saves no photo and no record, and does not
change a campaign.

**Caution: do not run the check from an address that must use the photo suggestion. The check blocks the photo
suggestion for the first address for up to 1 hour.**

During the check, no other person or program can use the photo suggestion from the first address, because such
requests change the count. Confirm this with `--exclusive`. If you are not sure, do not run the check. Without the
option, the script sends no request and gives `NOT PROVEN`.

Give the URLs of the web app and the API:

```sh
bash infra/rate-limit-check.sh --exclusive WEB_URL API_URL
```

The first address is the IPv4 address of the computer. The second address is its IPv6 address.

1. The script sends requests from the first address through the web app until the answer is 429 (maximum 65).
2. It sends one request from the second address through the web app. The answer must be 422.
3. It sends one request from the first address directly to the API. The answer must be 429. This step is
   necessary, because the address of the web server can change on Cloud Run. Then steps 1 and 2 can be correct
   by chance.

| Result       | Exit code | Meaning |
| ------------ | --------- | ------- |
| `PASS`       | 0         | The three answers are correct. |
| `FAIL`       | 1         | The second address got 429, or the API does not refuse the direct request. |
| `NOT PROVEN` | 2         | The script could not do the check. The line gives the reason. This result is not a PASS. |

The first address must get exactly 60 answers with 422 before the 429, and the time in the direct 429 (`Retry-After`) must
show that the count started in this run. A new run in less than 1 hour gives `NOT PROVEN`, because the first address
has an old count. If the second address gets 429, the cause is one count for the two addresses, or an old count of
the second address.

If the computer has no IPv6, the script gives `NOT PROVEN: no second address`. When steps 1 and 3 are correct, the
line also gives a time limit with the date (UTC). Before this time, do step 2 from a different computer. This computer must use a
different network, for example a mobile network. It needs only a copy of the file `rate-limit-check.sh`, not the
repo:

```sh
bash rate-limit-check.sh --second WEB_URL
```

- `ONLY STEP 2 IS CORRECT` (exit code 3): the second address got 422. The full check is a PASS only when steps 1 and
  3 are correct, and the date and the time of this answer are before the time limit. After the time limit, it is not proven.
- `FAIL` (exit code 1): the second address got 429.
- `NOT PROVEN` (exit code 2): the web app gave a different answer or no answer.

On a local stack, `--local` sets `X-Forwarded-For` to give two addresses. Do not use it for
staging: Google adds the true address after it, thus the script refuses a URL that is not local. The local
API must have `K_SERVICE` set, because it then reads `X-Forwarded-For` of a direct client. Two tests are not in
the CI:

- `bash tests/deploy/rate-limit-stack.sh` starts a local stack. It shows PASS with the shared value, FAIL when
  the API does not have it, and NOT PROVEN with the web app stopped.
- `bash tests/deploy/rate-limit-check.test.sh` shows the result for each group of answers. It needs no app.

## The bot check of the moderator queue (SR-03)

The bot model (B-72) scores the visit events of each session when the moderator opens the queue.
The query reads only the newest `BOT_EVENTS` = 10,000 events (`services/api/app/bot/sessions.py`),
with `LIMIT` in the SQL, before the model scores them. Thus the queue stays fast when the log has
many events, also between two runs of the purge. A session at the cut keeps only its newer events.

The value: in a test on PostgreSQL 16, the check of 10,000 events took about 0.2 s, with 1, 10 or
100 events in each session. The flag only helps the moderator, and it never blocks, deletes or
changes an event (#2731).

## Duplicate checks (B-33)

The review queue of the moderator marks a campaign as a "Possible duplicate" ("Mungkin pendua"),
with the reason and the name, shelter and status of the other campaign. The mark only helps the
moderator to compare. It never rejects, hides or blocks a campaign, and it changes no data: only
the moderator approves or rejects (B-26).

| Reason       | Rule |
| ------------ | ---- |
| Same story   | A story text of the campaign is the same as a story text of another campaign (any shelter, any status, any language), after the API changes each group of space characters to one space, removes the spaces at the ends and makes all letters lower case. The space characters are those of JavaScript `trim()`, also the no-break space. An empty story never matches. |
| Same photo   | The SHA-256 of the photo file of step 1 is the same as the photo hash of another campaign. |

- The API checks each campaign in the queue when the moderator opens the queue
  (`GET /moderation/queue`, `services/api/app/moderation/duplicates.py`). Thus the result is
  always for the data as it is now.
- The API keeps no photo (#2715). The browser makes the SHA-256 of the original photo file
  (`apps/web/lib/photoHash.ts`) and sends it as `photo_sha256` with the new campaign. The API
  keeps only this hash, in `campaigns.photo_sha256`. A campaign without a hash (an old draft, or a
  browser that cannot make it) has no photo check.
- Only an exact copy matches: a photo that is changed (cut, resized or saved again) has another
  hash. The evidence file is not compared.

## Malicious input (B-33)

The API tests `services/api/tests/api/test_b33_malicious_*.py` send SQL injection text, script
text, control characters, a NUL character and very large text to each text input of the API: the
request bodies, the path ids, the search and the filters, the `Idempotency-Key` header and the
session cookie. Each test proves that the API refuses the input with a clear 4xx, or keeps the
text exactly; that no other data changes (a snapshot of all tables before and after); and that the
API gives no 500. The web shows all text of the API as plain text (React text nodes); the e2e test
`tests/e2e/specs/b33/db/duplicate.spec.ts` proves that script text in the review queue never runs.
