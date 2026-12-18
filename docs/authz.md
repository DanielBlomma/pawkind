# Roles and access (authorization)

This file gives the roles of PawKind and what each role can do on each API endpoint.
The API in `services/api` enforces it. The tests in `services/api/tests/api` prove it.

## Roles

| Role | Account | How the API knows the role |
|---|---|---|
| Donor | No account. A donor donates without login. | No session cookie. |
| Sponsor | No account (decision #2595). | No session cookie. |
| Shelter member | Yes. A member belongs to one shelter. | The session cookie of a member. |
| Moderator | Yes, one account with no shelter. | The session cookie of the moderator. |

The donor and the sponsor use the same open endpoints as each person without login.
The table calls them "No login".

## Endpoints

| Endpoint | No login (donor, sponsor) | Shelter member of shelter A | Moderator |
|---|---|---|---|
| `GET /health` | Yes | Yes | Yes |
| `GET /campaigns` | Yes | Yes | Yes |
| `GET /campaigns/{campaign_id}` | Yes | Yes | Yes |
| `POST /donations` (simulated) | Yes | Yes | Yes |
| `POST /sponsorships` (simulated) | Yes | Yes | Yes |
| `POST /auth/login` | Yes | Yes | Yes |
| `POST /auth/logout` | Yes (no effect) | Yes | Yes |
| `GET /auth/me` | 401 | Yes: its own account | Yes: its own account |
| `GET /shelters/{shelter_id}/campaigns/{campaign_id}/donations`, shelter A | 401 | Yes | 403 |
| The same, another shelter B | 401 | 403 | 403 |
| The same, the demo shelter `paws-haven-kl` | Yes (read only) | Yes (read only) | Yes (read only) |

- 401 `Login required`: the request has no valid session cookie.
- 403 `No access to this shelter`: the login is not of that shelter. An unknown shelter gives
  the same 403, so that nobody learns which shelters exist.
- 404 `Campaign not found`: the shelter has no such campaign. A campaign of another shelter in
  the path of shelter A also gives this 404.

## Shelter scope

Each endpoint with data of one shelter has `{shelter_id}` in its path and uses the shared
dependency `ShelterScope` (`services/api/app/auth/scope.py`). The dependency gives the shelter
only when the logged-in member belongs to it. Each new scoped endpoint must also get an
isolation check in `services/api/tests/api/isolation.py`. The test
`tests/api/test_tenant_isolation.py` fails when a scoped endpoint has no isolation check.

### Exception: the demo shelter

Each person can read (GET and HEAD) the data of the demo shelter `paws-haven-kl` without login.
The open demo shelter dashboard needs this, because judges and test persons use it without an
account (decisions #2302 and #2595). The exception is for reading only: a change (POST, PUT,
PATCH, DELETE) to the demo shelter needs the login of a member of the demo shelter.

## Login and session

- `POST /auth/login` with `{"email": "...", "password": "..."}`. The email ignores case and the
  spaces at the ends. A wrong email and a wrong password give the same 401
  `Wrong email or password`.
- The answer sets the cookie `pawkind_session`: HttpOnly, Secure, SameSite=Lax, Path=/, for
  12 hours. The cookie has a random token. The database has only the SHA-256 hash of the token.
- `GET /auth/me` gives `{"email", "role", "shelter_id"}`. The role is `shelter_member` or
  `moderator`. The `shelter_id` of the moderator is `null`.
- `POST /auth/logout` deletes the session in the database and removes the cookie.
- The passwords are argon2id hashes. No password and no session token is in the logs or in an
  API answer. On `/auth`, a 422 answer does not show the input.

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
  The new campaigns stay in the browser tab, with one sessionStorage key for each dashboard:
  `pawkind-new-campaigns` for the demo, `pawkind-new-campaigns-{shelter_id}` for a member.
- "Log out" posts to `POST /auth/logout` and removes the cookie.

## Make an account

Only a person with access to the database makes an account. Sign-up comes later (B-62).
In `services/api`, with `DATABASE_URL` set:

```sh
# A member of one shelter:
uv run python -m app.auth member --shelter paws-haven-kl --email staff@example.org
# The moderator:
uv run python -m app.auth moderator --email moderator@example.org
```

The command asks for the password two times and does not show it (no echo). The password must
have 12 to 1,024 characters. An email can have one account only, as a member or as the moderator.
The command writes only `The account EMAIL is ready.` and never the password.
