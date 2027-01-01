# The anonymous event log (B-72)

The API keeps an anonymous event log for each browser tab. The bot model of notebook 05
(`ml/notebooks/05-bots.ipynb`) computes the features of a session from these events. The
model only flags a session for the moderator. It never blocks, deletes or changes a donation.
The moderator sees the flagged sessions in `GET /moderation/queue` (`docs/authz.md`).

## What is an event

| Event | When |
|---|---|
| `donation` | The API records a new simulated donation. A replay with the same `Idempotency-Key` adds no second event. |
| `click` | The visitor pushes a campaign card or a Donate button of a campaign. |
| `share` | The visitor pushes Share, Copy link or a share link (WhatsApp, Facebook or X) on the receipt. |

The donor sees no new text, field or control.

## The fields of an event

The table `visit_events` keeps these fields and no other data.

| Field | Content | Why the API keeps it |
|---|---|---|
| `id` | A random uuid of the event | The key of the row. |
| `session_id` | A random uuid of the browser tab. The web app makes it in the `sessionStorage` key `pawkind-visit`, and the browser removes it when the tab closes. It has no link to a person, an account or a device. | The model groups the events of one session. |
| `kind` | `donation`, `click` or `share` | The feature `repeated_amount_share` uses the donations. |
| `campaign` | The id (slug) of a published campaign, for example `milo-vaccines`. The API keeps no click or share of another value. | The feature `campaign_count`. |
| `amount` | The amount of a donation in RM. Empty for a click or a share. | The feature `repeated_amount_share`. |
| `ua_class` | The class of the user agent: `browser`, `automation` (for example a headless browser or a script) or `unknown` (empty). The API never keeps the full user agent. | The features `ua_automation` and `ua_unknown`. |
| `ip_hash` | The HMAC-SHA256 of the IP address with a salt. The API never keeps the clear IP address. Empty when the API has no salt. | A person with access to the database can see that two sessions come from the same address, with no address. The API gives it to nobody, also not in the queue of the moderator. |
| `is_demo` | `true` only for seed data. Its default is `false`, so a real event is `false`. Each table of the API has this column. | All tables of the API keep the same flag for the demo fixtures. The seed adds no visit events. |
| `created_at` | The time of the event | The features `events_per_minute`, `median_gap_seconds` and `gap_cv`, and the retention. |

## Retention: 30 days

When the purge runs, it deletes each event, with its hash, that is older than 30 days. The age of
an event starts at `created_at`. On staging, the purge runs at these times:

- One time each day, by the schedule of the job `purge` in `.github/workflows/deploy.yml`
  ([The daily purge](deploy.md#the-daily-purge)).
- In each deploy, after the migration and the demo data (`services/api/migrate-and-seed.sh`).

A person can also run the purge by hand, with this command in `services/api`. It uses the database
of `DATABASE_URL`:

```sh
uv run python -m app.events.purge
```

Thus an event can stay for more than 30 days, until the next purge run. With the daily run, the
purge normally deletes it not later than 31 days after the event. If a run is late or fails, the
event can stay longer. The next run that works deletes each event that is then older than 30 days.

The retention of 30 days is a decision of the orchestrator. Daniel can change it.

## The salt

The API reads the salt from the environment variable `EVENT_IP_SALT`, never from the repo. Use a
long random value, for example from `openssl rand -hex 32`, and keep it in a secret store.
Without `EVENT_IP_SALT`, the API keeps no IP hash, because a hash with no salt of an IPv4 address
is easy to reverse. Staging has no `EVENT_IP_SALT` yet, so staging keeps no IP hash.

## No clear IP address or user agent in the logs

- The web server sends the IP address of the browser to the API in the header `X-Visit-IP`, and
  the user agent of the browser in `User-Agent`. The API makes the hash and the class at once and
  does not log the headers.
- The API image starts uvicorn with `--no-access-log`, because the access log has the IP address.
- When an event fails, the API logs only the class of the error. The donation still succeeds.

## The event log never stops or slows a donation

The API writes each event after the answer, in its own threads and with its own small database
pool. When all event slots are busy, the API drops the event at once. The donation never waits
for an event.
