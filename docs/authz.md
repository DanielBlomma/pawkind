# Roles and access (authorization)

This file gives the roles of PawKind and what each role can do on each API endpoint.
The API in `services/api` enforces it. The tests in `services/api/tests/api` prove it.

## Roles

| Role | Account | How the API knows the role |
|---|---|---|
| Donor | No account. A donor donates without login. | No session cookie. |
| Donor account | Optional (B-119): only an email and a password, active at once. | The session cookie of a donor. |
| Sponsor | No account (decision #2595). | No session cookie. |
| Shelter member | Yes. A member belongs to one shelter. | The session cookie of a member. |
| Moderator | Yes, one account with no shelter. | The session cookie of the moderator. |

The donor and the sponsor use the same open endpoints as each person without login.
The table calls them "No login". A donor account has no shelter rights and no moderator rights:
it gets 403 on each shelter endpoint, also on the demo shelter, and on each moderator endpoint. Only a donor uses the endpoints of `/donor`, and each of them gives only the data of
the logged-in donor.

## Endpoints

| Endpoint | No login (donor, sponsor) | Shelter member of shelter A | Moderator | Donor account |
|---|---|---|---|---|
| `GET /health` | Yes | Yes | Yes | Yes |
| `GET /campaigns` | Yes | Yes | Yes | Yes |
| `GET /campaigns/{campaign_id}` | Yes | Yes | Yes | Yes |
| `POST /donations` (simulated) | Yes | Yes | Yes | Yes: the donation goes into the account |
| `POST /sponsorships` (simulated) | Yes | Yes | Yes | Yes |
| `POST /events` (anonymous visit event, [event-log.md](event-log.md)) | Yes | Yes | Yes | Yes |
| `GET /openapi.json` (API documentation) | Yes | Yes | Yes | Yes |
| `HEAD /openapi.json` (API documentation) | Yes | Yes | Yes | Yes |
| `GET /docs` (API documentation) | Yes | Yes | Yes | Yes |
| `HEAD /docs` (API documentation) | Yes | Yes | Yes | Yes |
| `GET /docs/oauth2-redirect` (API documentation) | Yes | Yes | Yes | Yes |
| `HEAD /docs/oauth2-redirect` (API documentation) | Yes | Yes | Yes | Yes |
| `GET /redoc` (API documentation) | Yes | Yes | Yes | Yes |
| `HEAD /redoc` (API documentation) | Yes | Yes | Yes | Yes |
| `POST /auth/signup` | Yes: a new shelter and its first member | Yes | Yes | Yes |
| `POST /auth/donor-signup` | Yes: a new donor account | Yes | Yes | Yes |
| `POST /auth/login` | Yes | Yes | Yes | Yes |
| `POST /auth/logout` | Yes (no effect) | Yes | Yes | Yes |
| `GET /auth/me` | 401 | Yes: its own account | Yes: its own account | Yes: its own account |
| `GET /shelters/{shelter_id}/campaigns/{campaign_id}/donations`, shelter A | 401 | Yes | 403 | 403 |
| The same, another shelter B | 401 | 403 | 403 | 403 |
| The same, the demo shelter `paws-haven-kl` | Yes (read only) | Yes (read only) | Yes (read only) | 403 |
| `POST /shelters/{shelter_id}/publish`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| The same, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `PUT /shelters/{shelter_id}/place`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| The same, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `GET /shelters/{shelter_id}/campaigns`, `GET /shelters/{shelter_id}/campaigns/{campaign_id}`, shelter A | 401 | Yes | 403 | 403 |
| The same, another shelter B | 401 | 403 | 403 | 403 |
| The same, the demo shelter `paws-haven-kl` | Yes (read only) | Yes (read only) | Yes (read only) | 403 |
| `POST /shelters/{shelter_id}/campaigns`, `POST /shelters/{shelter_id}/campaigns/{campaign_id}/revisions`, `POST /shelters/{shelter_id}/campaigns/{campaign_id}/publish`, `POST /shelters/{shelter_id}/campaigns/{campaign_id}/updates`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| The same, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `GET /shelters/{shelter_id}/campaigns/{campaign_id}/draft` (the state of the AI draft), shelter A | 401 | Yes | 403 | 403 |
| The same, another shelter B | 401 | 403 | 403 | 403 |
| The same, the demo shelter `paws-haven-kl` | Yes (read only) | Yes (read only) | Yes (read only) | 403 |
| `POST /shelters/{shelter_id}/campaigns/{campaign_id}/draft` (start the AI draft), shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| The same, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `GET /shelters/{shelter_id}/campaigns/{campaign_id}/share-kit` (the Share kit, B-139), shelter A | 401 | Yes, only a published campaign | 403 | 403 |
| The same, another shelter B | 401 | 403 | 403 | 403 |
| The same, the demo shelter `paws-haven-kl` | Yes, only a published seed campaign (a campaign that a member made: 401) | A member of `paws-haven-kl`: yes, each published campaign. A member of another shelter: only a published seed campaign (a campaign that a member made: 403) | Only a published seed campaign (a campaign that a member made: 403) | 403 |
| `GET /shelters/{shelter_id}/campaigns/{campaign_id}/provenance`, shelter A | 401 | Yes | 403 | 403 |
| The same, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `GET /shelters/{shelter_id}/campaigns/{campaign_id}/photos`, `GET /shelters/{shelter_id}/campaigns/{campaign_id}/photos/{photo_id}`, shelter A | 401 | Yes, in each status | 403 | 403 |
| `POST /shelters/{shelter_id}/campaigns/{campaign_id}/photos`, `DELETE /shelters/{shelter_id}/campaigns/{campaign_id}/photos/{photo_id}`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| The photo endpoints above, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `GET /shelters/{shelter_id}/campaigns/{campaign_id}/evidence` (the evidence file, B-156) and `GET /shelters/{shelter_id}/campaigns/{campaign_id}/evidence/status`, shelter A | 401 | Yes, in each status | 403 | 403 |
| `PUT /shelters/{shelter_id}/campaigns/{campaign_id}/evidence`, shelter A | 401 | Yes, when shelter A is approved and the campaign is a draft | 403 | 403 |
| The evidence endpoints above, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `GET /campaigns/{campaign_id}/photos/{photo_id}` | Yes, only a published campaign (else 404) | Yes, the same | Yes, the same | Yes, the same |
| `POST /species/suggestion` (cat or dog for one photo, B-144) | Yes | Yes | Yes | Yes |
| `GET /shelter-pages` (the approved shelters, B-75) | Yes | Yes | Yes | Yes |
| `GET /shelter-pages/{shelter}` (the public page, B-75) | Yes, only an approved shelter (else 404), only the team persons with consent | Yes, the same | Yes, the same | Yes, the same |
| `GET /shelter-pages/{shelter}/photos/{photo_id}` | Yes, only the shelter photo or the photo of a person with consent, of an approved shelter (else 404) | Yes, the same | Yes, the same | Yes, the same |
| `GET /shelters/{shelter_id}/page` (the page with each team person), shelter A | 401 | Yes, in each status | 403 | 403 |
| `GET /shelters/{shelter_id}/page/photos/{photo_id}`, shelter A | 401 | Yes, in each status | 403 | 403 |
| `PUT /shelters/{shelter_id}/page/about`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| `PUT /shelters/{shelter_id}/page/photo`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| `POST /shelters/{shelter_id}/page/team`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| `PUT /shelters/{shelter_id}/page/team/{person_id}`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| `DELETE /shelters/{shelter_id}/page/team/{person_id}`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| `PUT /shelters/{shelter_id}/page/team/{person_id}/photo`, shelter A | 401 | Yes, when shelter A is approved | 403 | 403 |
| The shelter page endpoints of `/shelters/{shelter_id}/page` above, another shelter B or the demo shelter | 401 | 403 | 403 | 403 |
| `POST /campaigns/{campaign_id}/reports` | Yes | Yes | Yes | Yes |
| `GET /moderation/queue` | 401 | 403 | Yes | 403 |
| `POST /moderation/shelters/{shelter_slug}/approve` | 401 | 403 | Yes | 403 |
| `POST /moderation/shelters/{shelter_slug}/reject` | 401 | 403 | Yes | 403 |
| `GET /moderation/shelters/{shelter_slug}/history` | 401 | 403 | Yes | 403 |
| `POST /moderation/campaigns/{campaign_id}/approve` | 401 | 403 | Yes | 403 |
| `POST /moderation/campaigns/{campaign_id}/reject` | 401 | 403 | Yes | 403 |
| `GET /moderation/campaigns/{campaign_id}/history` | 401 | 403 | Yes | 403 |
| `GET /moderation/campaigns/{campaign_id}/provenance` | 401 | 403 | Yes | 403 |
| `GET /moderation/campaigns/{campaign_id}/evidence` (the evidence file, B-156) | 401 | 403 | Yes, in each status | 403 |
| `POST /donor/claims` | 401 | 403 | 403 | Yes: only a receipt with the claim token of its browser |
| `PUT /donor/follows/{campaign_id}`, `DELETE /donor/follows/{campaign_id}` | 401 | 403 | 403 | Yes: only its own follows |
| `GET /donor/animals` | 401 | 403 | 403 | Yes: only its own data |

- 401 `Login required`: the request has no valid session cookie.
- 403 `No access to this shelter`: the login is not of that shelter. An unknown shelter gives
  the same 403, so that nobody learns which shelters exist.
- 403 `Waiting for review`: the shelter of the member waits for review, so it cannot publish.
- 403 `Shelter rejected`: the moderator rejected the shelter of the member, so it cannot publish.
- 403 `Donor only`: the login is not of a donor. Each endpoint of `/donor` gives it to each shelter
  member and to the moderator, so that they cannot read the data of a donor.
- 403 `Moderator only`: the login is not of the moderator. Each endpoint of `/moderation` gives it
  to each shelter member, also of a shelter that waits for review.
- 404 `Campaign not found`: the shelter has no such campaign. A campaign of another shelter in
  the path of shelter A also gives this 404.
- 404 `Shelter not found`: no approved shelter has this id (B-75). A shelter that waits for review
  or that the moderator rejected gives the same 404 on its public page.
- 404 `Person not found`: the shelter has no such team person. A person of another shelter in
  the path of shelter A also gives this 404.
- 409 `Only a draft can be edited`, `Only a draft can be published` and
  `Not the newest revision`: see "Campaigns of a shelter (B-22)". 409
  `Only a published campaign gets updates`: see "Progress updates (B-32)".

## Shelter scope

Each endpoint with data of one shelter has `{shelter_id}` in its path and uses the shared
dependency `ShelterScope` (`services/api/app/auth/scope.py`). The dependency gives the shelter
only when the logged-in member belongs to it. Each new scoped endpoint must also get an
isolation check in `services/api/tests/api/isolation.py`. The test
`tests/api/test_tenant_isolation.py` fails when a scoped endpoint has no isolation check.

The endpoints of `/moderation` are not scoped to one shelter: only the moderator uses them, for
each shelter. They use the dependency `ModeratorOnly` (`services/api/app/moderation/scope.py`), and
their path has `{shelter_slug}`, not `{shelter_id}`. The test
`tests/api/test_moderation_access.py` fails when a route of `/moderation` does not use
`ModeratorOnly`, and it proves for each route that a visitor and a shelter member get a refusal
and change nothing.

### Exception: the demo shelter

Each person can read (GET and HEAD) the data of the demo shelter `paws-haven-kl` without login.
A donor account is the only login that cannot: it gets 403 on each shelter endpoint (B-119).
The open demo shelter dashboard needs this, because judges and test persons use it without an
account (decisions #2302 and #2595). The exception is for reading only: a change (POST, PUT,
PATCH, DELETE) to the demo shelter needs the login of a member of the demo shelter.
The open read of a campaign has `"evidence": null` in its facts, because only a member of the
shelter and the moderator see the name of the evidence file (B-156). Thus the two campaign reads
have `Cache-Control: private, no-store`.

## Login and session

- `POST /auth/login` with `{"email": "...", "password": "..."}`. The email ignores case and the
  spaces at the ends. A wrong email and a wrong password give the same 401
  `Wrong email or password`.
- The answer sets the cookie `pawkind_session`: HttpOnly, Secure, SameSite=Lax, Path=/, for
  12 hours. The cookie has a random token. The database has only the SHA-256 hash of the token.
- `GET /auth/me` gives `{"email", "role", "shelter_id", "shelter_name", "shelter_place",
  "shelter_status", "shelter_reason"}`. The role is `shelter_member`, `moderator` or `donor`. The
  `shelter_place` is the place of the shelter, `null` before a member sets it. The
  `shelter_status` is `waiting_for_review`, `approved` or `rejected`. The `shelter_reason` is the
  reason of the newest rejection of a rejected shelter, else `null`. The five shelter fields of the
  moderator and of a donor are `null`.
- `POST /auth/logout` deletes the session in the database and removes the cookie.
- The passwords are argon2id hashes. No password and no session token is in the logs or in an
  API answer. On `/auth`, a 422 answer does not show the input.

## Sign-up and review

- `POST /auth/signup` with `{"shelter_name": "...", "email": "...", "password": "..."}` and no
  other field (#2215). The name has 1 to 200 characters, the password 12 to 1,024. The answer is
  201 with the same body as `GET /auth/me`, and it sets the same session cookie as the login.
- The sign-up makes a new shelter with the status `waiting_for_review`, and its first member.
  The id (`shelter_id`) of the new shelter is the name in ASCII with a random end, for example
  `happy-tails-ipoh-3f9a1c`. The shelter has no location.
- An email that has an account (a member or the moderator) gives 409
  `An account with this email exists`, and the API makes no shelter and no member. This answer
  shows that the email has an account; B-62 asks for this clear error.
- `POST /shelters/{shelter_id}/publish` only examines the review status of the shelter, for a
  member of that shelter. The API gives 204 when the shelter is approved, 403
  `Waiting for review` when it waits for review, and 403 `Shelter rejected` when the moderator
  rejected it. The endpoint changes no data and publishes no campaign. The web app does not use
  it (SR-08 in [security-review.md](security-review.md)).
- The own dashboard of an approved shelter uses
  `POST /shelters/{shelter_id}/campaigns/{campaign_id}/publish`. The API keeps the campaign and
  gives it the status `in_review`. The approval of the moderator makes it public. See
  "Campaigns of a shelter (B-22)". A shelter that waits for review keeps its new campaigns in
  the browser tab.
- The seed shelters are approved. The moderator approves or rejects a new shelter in the review
  queue (see below). The moderator can also approve a shelter with a command, with the email of
  the moderator account. The command makes the same decision and audit event as the queue. In
  `services/api`, with `DATABASE_URL` set:

```sh
# The shelters that wait for review: id, name and the email of the member.
uv run python -m app.auth waiting
# Approve one shelter. After this, its members can publish.
uv run python -m app.auth approve --shelter happy-tails-ipoh-3f9a1c --moderator moderator@example.org
```

No email is sent: the factory has no mail service.

## Donor account (B-119)

A donor account is optional (#3113): a donation without login works as before (#2215).

- `POST /auth/donor-signup` with `{"email": "...", "password": "..."}` and no other field. The
  password has 12 to 1,024 characters. The account is active at once, with no review. The answer
  is 201 with the same body as `GET /auth/me` (role `donor`), and it sets the session cookie.
  An email that has an account (a member, the moderator or a donor) gives 409
  `An account with this email exists`. The donor logs in with `POST /auth/login`, as the staff.
- `POST /donations` of a logged-in donor puts the donation into the account at once. The body
  and the steps do not change.
- A donation without login can have `"claim_token"`: a new random uuid of the browser for each
  donation. The browser keeps it in the tab, never in a URL. The API keeps only a hash of it and
  never gives it back. The Idempotency-Key is not the proof, because it is in the URL of the
  review page. A repeat of the request with the same key and another token gives 409.
- `POST /donor/claims` with `{"reference": "...", "claim_token": "..."}` puts that receipt into
  the account of the logged-in donor (204). A wrong reference or token gives 404
  `Receipt not found`. A receipt of another donor account gives 409 `Receipt has another account`,
  and nothing changes. A second claim of the same donor gives 204 again.
- `PUT /donor/follows/{campaign_id}` follows a published campaign (else 404
  `Campaign not found`), and `DELETE /donor/follows/{campaign_id}` stops the follow. Both give 204,
  also when nothing changes.
- `GET /donor/animals` is the one read of the page "My animals": `donations` (reference, campaign
  id and name, amount, time, newest first) and `campaigns`: each published campaign with a
  donation or a follow of the donor, with the fields of a campaign card, `followed` and
  `newest_update` (the newest progress update in en and ms, or `null`).
- The tables keep no card data and no donor details on a donation: only the link to the account.
  `uv run python -m app.seed.reset` deletes each donor account that is not demo.

## Review queue and reports (B-26)

- `GET /moderation/queue` gives `{"shelters", "campaigns", "reported", "flagged_sessions"}`, each
  oldest first: the shelters that wait for review (id, name, email of the first member,
  `signed_up_at`), the campaigns in review, and the published campaigns with open reports
  (`flagged_sessions`: see below). A campaign item has the
  shelter, the animal, the target, the care purpose (`purpose`), the verification source, the
  story, the evidence records and the open reports (reason, note, date). `has_file` of an evidence
  record tells if the storage has the file ("Evidence file (B-156)").
- The queue also gives `flagged_sessions` (B-72), oldest first: the sessions of the anonymous
  event log (`docs/event-log.md`) that the bot model of notebook 05 flags. Each item has
  `session` (the first 8 characters of the random session id), `first_at`, `last_at`, `events`
  (the number of events), `score` (0 to 1) and `reason` (`{"en", "ms"}` in plain words: the
  features that added most to the score). An item never has the IP hash or the user agent class.
  Only the moderator gets the list, with `ModeratorOnly` as each other part of the queue.
- The API loads the bot model (`app/bot/`, byte copies of `ml/models/bot-manifest.json` and its
  model file) when it starts, and only when the SHA-256 of the file agrees with the manifest.
  Else the list is empty, the API logs `The bot model was not loaded: ... No session gets a flag.`
  and keeps running. A session is flagged when its score is at or above the `threshold` of the
  manifest. The flag only shows the session to the moderator: it never blocks, deletes or changes
  a donation, a click or a share, and the donations of a flagged session still add to the raised
  amount (#2469).
- `POST /moderation/shelters/{shelter_slug}/approve` and `.../reject`: only for a shelter that
  waits for review. An approved shelter can publish. A rejected shelter gets the status
  `rejected` and cannot publish.
- `POST /moderation/campaigns/{campaign_id}/approve` and `.../reject`: only for a campaign in
  review or a published campaign with open reports. Approve publishes a campaign in review, and
  a reported campaign stays published. Reject gives the status `rejected`: the campaign is not in
  the public list and its page gives 404. Each decision closes the open reports of the campaign.
- The moderator selects the type of help of a campaign in review at the approval (B-66, choice 1A
  of Daniel): `{"cause": "medical" | "food" | "sterilisation" | "rescue"}`. The values are `Cause`
  of `services/api/app/campaigns/schemas.py`. A campaign in review without a type of help and an
  approval without `cause` gives 422 `Type of help required`, and nothing changes. A campaign that
  already has a type of help needs no body; a `cause` replaces it. The `cause` changes only a
  campaign in review.
- An approval of a campaign in review that does not have all the fields of a public campaign page
  gives 409 `The campaign is not complete`.
- The queue gives `locale` and `translation` of each campaign (B-66): null for a campaign without
  a translation job, else `{"state": "pending" | "ready" | "failed", "error": code or null}`. A job
  after its deadline failed (`deadline`). An approval while the state is `pending` gives 409
  `The translation is in progress`. After `ready` or `failed` the moderator can approve; after a
  failure the public page shows the original text. The queue waits a maximum of 3 seconds while a
  translation is pending (B-81).
- A rejection needs `{"reason": "..."}` with 1 to 500 characters, without the spaces at the ends.
  Without a reason, the answer is 422 and nothing changes.
- A decision for a record that is not in the queue gives 409 `Not in the review queue`. An unknown
  shelter or campaign gives 404 `Not found`. Both change nothing.
- Each decision adds one `AuditEvent`: the moderator, the action (`shelter.approve`,
  `shelter.reject`, `campaign.approve` or `campaign.reject`) and the target. `AuditEvent` has no
  free text, so the reason of a rejection is in the table `decision_reasons`, with the id of its
  event. Only `app/moderation/decisions.py` sets a campaign to `rejected`.
- `GET /moderation/shelters/{shelter_slug}/history` and `.../campaigns/{campaign_id}/history`
  give the decisions about one shelter or campaign, oldest first: action, moderator email, date
  and reason.
- `POST /campaigns/{campaign_id}/reports` with `{"reason": "...", "note": "..."}` needs no login.
  The reason is `duplicate`, `photo_not_own`, `wrong_facts` or `other`. The note is optional,
  with a maximum of 500 characters. Only a published campaign can get a report (else 404). The
  answer is 204. A report only adds a record for the queue: it never changes the campaign, and
  its text never starts or authorizes an action (#2135).

## Campaigns of a shelter (B-22)

A member of an approved shelter makes, edits and publishes the campaigns of its shelter in the
API (#2715). The demo shelter without login keeps its campaigns in the demo store of the browser
(localStorage key `pawkind-demo`). Tabs on the same site in the same browser profile share them.

- `POST /shelters/{shelter_id}/campaigns` with `{"locale": "en" | "ms", "facts": {...}}` makes a
  draft. The facts are the facts of step 2 of a new campaign: `animal_name` (1 to 100
  characters), `species` (`cat` or `dog`), `age` (optional, 0 to 50), `care_need` (1 to
  300), `target` (RM 50 to RM 50,000) and `evidence` (`{"name", "type"}`, an image or a PDF). This
  request has only the name and the type of the evidence file. The file comes in its own upload
  ("Evidence file (B-156)"). Revision 1 is the text of the
  template of the prototype (`app/shelter_campaigns/template.py`). It has only the facts (#2132),
  and the text of a fact never becomes a part of the template (#2135). The answer is 201. An
  optional `"parts"` (as for the revisions below) is the text that the member edited in the
  browser tab while the shelter waited for review. When it is not the template text, it becomes
  revision 2 (`campaign.edit`) in the same transaction. An optional `"key"` (a UUID of the client)
  becomes the id of the campaign. A second request with the same key gives the campaign of the
  first (B-180), and the key of a campaign of another shelter gets 409.
- `POST /shelters/{shelter_id}/campaigns/{campaign_id}/revisions` with
  `{"parts": {"title", "story", "need"}}` saves an edit as a new revision. Each part has 1 to
  1,000 characters without the spaces at the ends (#2366). Only a draft can be edited, else 409.
- `POST /shelters/{shelter_id}/campaigns/{campaign_id}/publish` with `{"revision": N}` is "Approve
  and publish". N must be the newest revision, else 409 `Not the newest revision`. Without N the
  answer is 422. Then the status is `in_review`, and the moderator decides (B-26). A campaign
  goes to the moderator only with the story of its newest revision, the place of its shelter and
  one photo (B-66). Else the answer is 422 `{"detail": "Campaign incomplete", "missing": [...]}`
  with each missing part, in this order: `story`, `place`, `photo`. The campaign stays a draft.
- `PUT /shelters/{shelter_id}/place` with `{"place": "..."}` sets or changes the place of the
  shelter (B-66). The place is one id of `services/api/app/places.json`: the 13 states and 3
  federal territories of Malaysia (#2749). The web reads the same file. `GET /auth/me` gives it
  as `shelter_place` (null before the member sets it).
- The campaign keeps the language of its story (`locale`, `en` or `ms`). The name, the purpose
  and the story keep the text of the shelter. Until a campaign has the text in the other
  language (the translation, #3242), the public pages give the original text in each language.
- The send starts one translation job (`campaign_translation`, services/workflows) in the same
  transaction, and waits a maximum of 3 seconds for it (B-81). The worker adds the translation to
  the name, the purpose and the story only when the fact check accepts it. Else the campaign keeps
  only the original text, and the job records the failure. The public campaign page gives
  `original_locale` (null for a seed campaign) and `translated` (true when the other language is
  the translation).
- The about text and each team card keep their language (`about_locale`, `locale`): the page
  language of the first save (`locale` in the body of `PUT .../page/about`, `POST .../page/team`
  and `PUT .../page/team/{person_id}`, B-148). An edit keeps the saved language, the same as a
  campaign edit (B-66). A change of the about text, or of the role or the text
  of a card, starts one `shelter_text_translation` job and waits a maximum of 3 seconds for it.
  The name of a person never goes to the model. A change of only the name or the consent keeps
  the language and the translation. The worker writes the translation only for the job of the
  newest save, and only when the fact check accepts it. The page gives `about_translation` and
  `translation` (`{role, text}`) only for such a translation, else null. The seed texts are `en`.
- After the approval of the moderator (B-26), the public `verification` of an editor campaign
  without a verification source is the note "The PawKind moderator approved this campaign.", and
  `verified` stays false. A campaign with a stored evidence file gets a source at the approval
  ("Evidence file (B-156)"). The public `animal.image` is the path of its first photo,
  `/campaigns/{campaign_id}/photos/{photo_id}`.
- `GET /shelters/{shelter_id}/campaigns` gives the campaigns of the editor, newest first, and
  `GET /shelters/{shelter_id}/campaigns/{campaign_id}` gives one. Each item has `id`, `status`,
  `created_at`, `locale`, `facts` and the newest `revision` (`number`, `parts`, `created_at`).
  A seed campaign has no revision, so it is not in the list, and its read gives 404.
- A shelter that waits for review gets 403 `Waiting for review` for each change, and a rejected
  shelter gets 403 `Shelter rejected`. A refused request changes nothing.
- Each change adds one `AuditEvent`: the member (`actor_member_id`), the time (`created_at`), the
  action (`campaign.create`, `campaign.edit` or `campaign.publish`) and the revision
  (`target_type` `campaign_revision`, `target_id` the id of the revision).

## The AI draft of a campaign (B-28)

- `POST /shelters/{shelter_id}/campaigns/{campaign_id}/draft` (no body) starts the draft workflow
  of `services/workflows` once for a draft campaign. The job gets only the locale and the facts
  of the newest revision. A second call gives the same job. A campaign that is not a draft gives
  409. The same access as a change above.
- `GET /shelters/{shelter_id}/campaigns/{campaign_id}/draft` gives `{"state", "parts"}`. The state
  is `in_progress` (the job did not end and its deadline did not pass), `ai_ready` (`parts` is
  the AI draft) or `template` (the model failed, was not available, or the job did not end
  before its deadline). Without a started draft the answer is 404 `No draft`.
- The workflow saves no revision and cannot publish. The editor shows the AI draft, and the
  member approves it with the preview and "Approve and publish", as each other text.

## The Share kit of a campaign (B-139)

- `GET /shelters/{shelter_id}/campaigns/{campaign_id}/share-kit` gives
  `{"state", "texts", "facts_locale"}` for a published campaign. Each other status gives 409
  `Only a published campaign has a Share kit`. The first call adds the one job of the campaign
  (`share_kit:{campaign id}`); later calls add no job. The state is `in_progress`, `ready` or
  `failed` (the job failed, or its deadline passed). Like the draft, the call waits max 3 s while
  the job is in progress.
- When the state is `ready`, `texts` has the 6 post texts (`network`, `locale`, `text`, `parts`,
  `link`), and `facts_locale` (`en` or `ms`) is the language of the approved facts. In each other
  state, `texts` and `facts_locale` are null.
- `parts` has the parts of one text in sequence. Each part has a `kind` and a `text`, and the
  parts together give the full `text` of the post. There are three kinds:
  - `text`: the text of the template in the `locale` of the post, with the other facts in it (for
    example the animal name and the target).
  - `care_need`: the care need as the shelter wrote it. It keeps the language of the shelter
    (`facts_locale`), also in a text of the other language. The `short` template of TikTok does not
    use the care need, so its text has no `care_need` part.
  - `link`: the campaign link of the post, the same as the field `link`.
- The demo shelter is open to everyone only for its seed campaigns (no revision). A member of
  `paws-haven-kl` gets each published campaign of it. For a campaign that a member made, a call
  without login gets 401, and an account outside the shelter gets 403.
- The API locks the campaign row while it checks the status and starts the job, and it checks
  the status again with each read of the job: a campaign that the moderator rejects in that time
  gives 409. A job that did not fail and has other links (a new `WEB_URL`) goes back to the
  queue with the new links, also while it is in progress.
- `?retry=true` is "try again": a failed job goes back to the queue, in the same row. A call
  without it never changes a failed job. It is a GET, because the demo shelter is open only to
  read, and the judges use the demo shelter (#2595).
- The job gets the language and the facts of the newest revision. A seed campaign has no
  revision: it gets `en`, the animal, the en purpose and the target. The links go to the
  campaign page in en and ms on `WEB_URL` (the environment of the API, never the request).
  Without `WEB_URL` the answer is 503 `Share kit not available`, with no job.

## Progress updates (B-32)

- `POST /shelters/{shelter_id}/campaigns/{campaign_id}/updates` with
  `{"locale": "en" | "ms", "text": "...", "approved": true}` keeps a progress update. It is
  "Approve and publish" after the preview (#2330). Without `"approved": true` the answer is 422
  and the API keeps nothing, so an update without approval is never public. The text has 1 to
  1,000 characters without the spaces at the ends (#2366). Only a member of an approved shelter
  can add an update (403 as above), and only to a published campaign of its shelter (else 409
  `Only a published campaign gets updates`, or 404 for a campaign of another shelter). The answer
  is 201 with `date` (the date in Malaysia), `locale` and `text`.
- The update and one `AuditEvent` are one transaction: the member (`actor_member_id`), the time
  (`created_at`), the action `update.approve` and the update (`target_type` `progress_update`,
  `target_id` the id of the update).
- `GET /campaigns/{campaign_id}` shows the updates of a published campaign, newest first. The
  text of an update is in the language that the shelter used, also on the page of the other
  language.

## Provenance of a campaign (B-32)

- `GET /shelters/{shelter_id}/campaigns/{campaign_id}/provenance` gives the provenance of a
  campaign of the own shelter. Only a logged-in member of the shelter gets it: without login the
  answer is 401, also for the demo shelter, and another member or the moderator gets 403. A
  campaign of another shelter gives 404.
- `GET /moderation/campaigns/{campaign_id}/provenance` gives the same answer to the moderator
  (ModeratorOnly), for each campaign. An unknown campaign gives 404.
- The answer is a list, oldest first. Each entry has only `type`, `status`, `model_version`,
  `at` and `approved_by` (`{"role": "member" | "moderator", "id"}`, never the email):
  - `ai_draft`: a run of the AI draft workflow (B-28). The status is the state of the job, and
    `model_version` is the model of the draft (null when no model was called).
  - `revision_approval`: a member approved a revision with "Approve and publish".
  - `update_approval`: a member approved a progress update.
  - `moderator_decision`: the moderator approved (`approved`) or rejected (`rejected`) it.
- The answer never has the data, the prompt, the history or the error of a job, the text or the
  facts of a revision or an update, the reason of a decision, an email, a password or a token.

## Campaign photos (B-23)

The photos of a campaign are files in the storage of the API. The database keeps one
`media_assets` row for each photo: the shelter, the campaign, the storage key and the type.

- `POST /shelters/{shelter_id}/campaigns/{campaign_id}/photos` with a multipart field `file`
  uploads one photo. Only a member of the approved shelter that owns the campaign uploads. A
  request with no session or an invalid session gets 401, and an account without access gets 403.
  The API reads the content of the file, not the name or the Content-Type. It accepts JPEG, PNG
  and WebP up to 5 MB (`MAX_PHOTO_BYTES` in `app/photos/clean.py`). Each format has a limit
  of pixels, because each format needs a different quantity of memory
  (`MAX_MEGAPIXELS`, docs/deploy.md, step 12g): JPEG 25 million, PNG 35 million and WebP
  13 million. The errors are 413 `File too large: the maximum is 5 MB`, 413
  `Image too large: the maximum for WebP is 13 million pixels` (with the name and the limit of the
  format), 415 `Wrong file type: use JPEG, PNG or WebP` and 422 `Not a valid image`. The answer is
  201 with `id` and `content_type`. The shelter page editor compares the
  start `Image too large:` to show a different message (`apps/web/lib/shelterPage/store.ts`).
- The API keeps the size of the photo. Only a WebP with transparency that has more than 8 million
  pixels becomes smaller, with the same shape (B-197). A PNG with more than 1 MiB of text gets 422.
- The draft page of an own campaign, `/{locale}/shelters/drafts/{campaign_id}?dashboard=own`,
  uploads the first photo with this endpoint (`uploadOwnPhoto` in `apps/web/lib/ownPhoto.ts`). It
  sends a small JPEG copy as `file`, and `first=true` (B-180). When the browser has the hash of the
  selected file, it also sends `photo_sha256` for the duplicate check. When the campaign has a photo
  already, for example after a lost answer, the API gives the `id` and the `content_type` of that
  photo and stores nothing.
- The demo shelter keeps the photo in the browser. A shelter that waits for review also keeps it
  there. After the approval, the first save of the draft makes the campaign in the API and uploads
  the photo.
- One campaign has at most 10 photos (`MAX_CAMPAIGN_PHOTOS` in `app/photos/queries.py`, SR-12).
  At the maximum, an upload that would add a photo gets 409 `Too many photos`, and the API stores
  no file and no record. A request with `first=true` gets the first photo, also at the maximum.
  The API counts the photos after the rate limit and before it reads the image, so a refused
  upload decodes nothing. It locks the campaign row until the commit, so two uploads cannot both
  take the last free place. A delete of a photo makes space for a new upload again.
- Pillow decodes the photo and encodes only its pixels again, in the same type. The stored file
  has no EXIF, GPS, ICC, XMP or text metadata. A camera JPEG with MPF (a hidden second picture,
  for example an HDR gain map) is a JPEG: the API keeps only the first picture, upright, as a
  plain JPEG with no MPF data. The shelter page photos use the same check. The storage key is
  `shelters/{shelter uuid}/campaigns/{campaign uuid}/{photo id}.{jpg|png|webp}`.
- `GET .../photos` lists the photos (`id`, `content_type`), oldest first. `GET .../photos/{photo_id}`
  gives the file, in each status of the campaign, for the preview. `DELETE .../photos/{photo_id}`
  deletes the row and then the file (204). These routes need the login of a member of the
  shelter, also for the demo shelter. A campaign of another shelter gives 404. An editor
  campaign in review or published keeps its last photo: its delete gives 409
  `The campaign needs its last photo` (B-66).
- `GET /campaigns/{campaign_id}/photos/{photo_id}` gives the file to everyone, only when the
  campaign is published. A draft, a campaign in review, a rejected campaign or an unknown photo
  gives 404 `Photo not found`, so that nobody learns that the file exists.
- The setting `MEDIA_STORAGE` selects the storage: `local` (the default) keeps the files in the
  folder `MEDIA_DIR` (default `services/api/media`, which git ignores). `gcs` keeps them in the
  Google Cloud Storage bucket `MEDIA_BUCKET`. The deploy workflow uses `gcs` with the bucket
  `PROJECT_ID-media` of docs/deploy.md. The API never makes a bucket.

## Evidence file (B-156)

A campaign has at most one evidence file, for example the cost estimate of a vet. It is private in
each status, also after the approval: only the members of the shelter of the campaign and the
moderator open it. The file is in the same storage as the photos. `evidence.storage_key` has its
key, `shelters/{shelter uuid}/campaigns/{campaign uuid}/evidence`. It is null when the API has no
file, for example for an old campaign.

- `PUT /shelters/{shelter_id}/campaigns/{campaign_id}/evidence` with a multipart field `file` keeps
  the file (204). Only a member of an approved shelter uploads. The API reads the content of the
  file, not the name or the Content-Type. It accepts JPEG, PNG, WebP and PDF up to 5 MB. An image
  gets the check, the limits of pixels and the new encoding of a photo (B-23), with the same errors.
  A PDF stays as it is. The API reads its page list and its first page (`pypdf`), and gives 422
  `Not a valid PDF, or it needs a password` for a broken or a locked PDF.
- Only a draft accepts the file, else 409 `Only a draft can get evidence`. The upload and the send to
  the review lock the campaign row. Thus the file cannot change after the send, and the moderator
  approves the file that the moderator opened.
- The first stored file stays. The same file again, for example after a lost answer, gives 204 and
  changes nothing. A different file gives 409 `The campaign has a different evidence file`. The
  storage key is fixed for the campaign, so an upload after a failed one writes the same object. When the storage lost the file, a draft
  accepts a file again.
- `GET` with the same path gives the file to a member of the shelter. The open read of the demo
  shelter does not apply. `GET /moderation/campaigns/{campaign_id}/evidence` gives it to the
  moderator. Without a stored file, the answer is 404 `Evidence file not found`.
- `GET /shelters/{shelter_id}/campaigns/{campaign_id}/evidence/status` gives `{"saved": true}` to a
  member of the shelter when the storage has the file, else `{"saved": false}`. It does not read the
  file. The draft page asks it each time it opens, so it never shows an old answer.
- The file answer has `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`,
  `Content-Security-Policy: default-src 'none'; sandbox` and `Content-Disposition: attachment` with a
  fixed name (`evidence.pdf`). Thus no shared cache keeps the file, and the browser does not run it
  as a part of the app.
- The review queue has one link to the file. It uses `GET /api/moderation/campaigns/{campaign_id}/evidence`
  of the web app, which sends the session cookie to the API and keeps the headers above. The browser
  downloads the file, and the queue stays open.
- The approval of a campaign in review makes the need verified when the storage has its file and the
  campaign has no verification source. Then the public `verification` is "The shelter gave an evidence
  file, and the PawKind moderator approved the campaign.", and `verified` is true. The API does not
  record if the moderator opened the file, so no text says it. A campaign without a stored file keeps
  the approval note. The approval of a reported campaign does not change `verification`.
- No public endpoint gives the file, its key or its name. No model gets the file.

## Species suggestion (B-144)

`POST /species/suggestion` with a multipart field `file` gives cat or dog for one photo of the
new campaign form. It needs no login, because the demo shelter has none. The web app sends it
through its route `/api/species/suggestion` (`apps/web/lib/apiForward.ts`), as the photo upload.

- The file rules and the errors are those of the photo upload above: JPEG, PNG or WebP, up to
  5 MB and the pixel limit of the format, else 413, 415 or 422 with a text `detail`. A request
  with no file gets the 422 of the request validation, with a list in `detail`.
- The answer is 200 `{"suggestion": {"species": "cat", "confidence": 0.97}}` or 200
  `{"suggestion": null}`. The confidence is the probability of the type, from 0.5 to 1.
- No suggestion (`null`) when the confidence is below `MIN_CONFIDENCE` (0.90, in
  `app/species/routes.py`), when the model is missing or fails, or when the photo data is broken
  (also a PNG that Pillow `verify()` refuses or that does not end with its IEND chunk).
  The model files and their settings are in `ml/models/README.md`.
- The API keeps no photo and writes no row. Only the rate limit `species_suggestion` counts the
  request, before the API reads the photo (docs/abuse-controls.md).

## Web app

The browser never calls the API. The server of the web app (`apps/web`) calls the API with
`API_URL`:

- `/{locale}/shelters/login` posts the email and the password to `POST /auth/login` in a server
  action. The web app keeps the same cookie `pawkind_session` on its own origin, HttpOnly, Secure,
  SameSite=Lax. It sends the cookie to the API on each request for a member.
- `/{locale}/shelters`: with the session of a member, the dashboard of the own shelter. Without
  login, the links "Log in" and "Try the demo shelter". The moderator has no shelter dashboard.
- `/{locale}/shelters/demo`: the demo shelter dashboard, without login.
- The flows of a dashboard (new campaign, draft editor, update) of a member have
  `?dashboard=own` in the URL, and go back to that dashboard. Without it, they are demo flows.
  The demo keeps its campaigns and updates in the demo store of the browser (localStorage key
  `pawkind-demo`, never the API). A member that waits for review keeps its new campaigns in the
  browser tab (sessionStorage key `pawkind-new-campaigns-{shelter_id}`).
- "Log out" posts to `POST /auth/logout` and removes the cookie.

## Make an account

A shelter makes its own account with `POST /auth/signup`. A person with access to the database
makes a member of an existing shelter and the moderator. In `services/api`, with `DATABASE_URL` set:

```sh
# A member of one shelter:
uv run python -m app.auth member --shelter paws-haven-kl --email staff@example.org
# The moderator:
uv run python -m app.auth moderator --email moderator@example.org
```

The command asks for the password two times and does not show it (no echo). The password must
have 12 to 1,024 characters. An email can have one account only, as a member or as the moderator.
The command writes only `The account EMAIL is ready.` and never the password.
