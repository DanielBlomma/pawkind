# Workflows

The durable job queue and the workflow runner of PawKind. The queue is the PostgreSQL table
`workflow_runs` (no Redis). The table and its migrations are in `services/api`, because the
API and the worker use one database with one migration history.

## How it works

- `workflows/model.py`: the typed parts. A `Workflow` has a `kind`, a list of `Node`s, a retry
  limit (`max_attempts`), a `deadline` for the run and a `retry_delay`. A `Node` has a name, a
  step function (it gets the `Job` and gives the new data) and the name of the next node.
- `workflows/queue.py`: `enqueue()` adds a job for a shelter. A job has an idempotency key. A
  second job with the same key and the same shelter adds no row: `enqueue()` gives the id of the
  first job, and no work runs again. Two shelters can use the same key.
- `workflows/worker.py`: the worker takes the oldest job that is ready (with a row lock and
  `SKIP LOCKED`), and gets a lease (`locked_until`). After each node, it keeps the next node and
  the data in the table (a checkpoint). After the last node, the same statement sets the end
  state. When a worker stops, the lease ends, and another worker
  continues the job at the node of the last checkpoint.
- `workflows/tools.py`: the tools and the guard. See "Tools and the allowlist".
- `workflows/history.py`: one entry of the history. See "The history of a run".
- `workflows/demo.py`: the demo workflow. The node `prepare` counts the words of `data["text"]`
  with the tool `word_count`. The node `work` fails on purpose up to `data["fail_attempts"]`
  tries.

The states of a job:

| State       | Meaning                                                                    |
| ----------- | -------------------------------------------------------------------------- |
| `queued`    | The job waits for a worker. After a failed try, it waits for `retry_delay`. |
| `running`   | A worker has the lease.                                                    |
| `succeeded` | All nodes ran.                                                             |
| `failed`    | The last try failed. `error` has the exception class or `worker_stopped`.   |
| `timed_out` | The run passed its deadline, also in its last node. `error` is `deadline`. |

Each try adds 1 to `attempts`, also a try where the worker stopped. `attempts` also is the
ownership token: a worker that lost its lease cannot change the job any more. The `error` column
has only a short code, never the exception message, so that no secret goes into the table.

A node must end before the lease ends (default 1 minute). A node must be safe to run again,
because a worker can stop during a node, and the next worker then runs that node again.

## The history of a run

The column `workflow_runs.history` (JSONB, a list) has one entry for each node that ran. The
statement that keeps the checkpoint, or the failed try, also adds the entry. Thus a worker that
lost its lease adds no entry. A node where the worker stopped has no entry, and the next try
adds its own entry. An entry has:

| Key          | Value                                                              |
| ------------ | ------------------------------------------------------------------ |
| `node`       | The name of the node.                                              |
| `attempt`    | The try (1 for the first try).                                     |
| `started_at` | The start time of the node (ISO 8601, UTC).                        |
| `ended_at`   | The end time of the node (ISO 8601, UTC).                          |
| `result`     | `ok` or `error`.                                                   |
| `error`      | The exception class name, or `null`.                               |
| `tools`      | Each tool call: `{"tool": name, "outcome": "called" or "refused"}` |

The history has no secrets, because it never keeps the data of the job, the arguments or results
of a tool, or the message of an exception. It keeps only codes, names and times.

Do not put secrets in the data of a job, because the `data` column keeps the data as it is. A
tool reads its keys from the environment.

## Tools and the allowlist

A step gets the job and a `Toolbox`, and calls a tool with `tools.call(name, args)`. The worker
has all the tools (`TOOLS` in `workflows/tools.py`). A workflow can call only the names in its
`tools` (the allowlist). The guard refuses each other name: the tool does not run, the call gets
`ToolRefused`, and the history records `refused`. When `ToolRefused` comes out of the node, the
job stops at once as `failed` with the error `ToolRefused`, because a new try gives the same
refusal.

Text in uploaded content is untrusted. Only the code of the workflow sets the allowlist, and only
the code of a node selects the name of a tool. Never take the name of a tool or the allowlist
from the data of a job.

## The campaign draft workflow (B-28)

`workflows/drafts/` has the workflow `campaign_draft`. Its input is `{"locale": "en" or "ms",
"facts": {...}}`: the approved facts of the shelter (the `Facts` of `services/api`). Its output
is `data["draft"]`.

- The model never writes text. It selects one id of the fixed templates in
  `drafts/templates.py`. Code fills the template with the facts. Thus the draft has only the
  facts of the shelter (#2132), and each fact stays as the shelter wrote it.
- `drafts/validate.py` accepts only `{"template": <a known id>}`. Each other reply, for example
  a text with an invented fact or an extra field, gives the template draft (`rejected`).
- The template draft is `standard`, the template of the prototype (`make_draft` in
  `services/api/app/shelter_campaigns/template.py`). It also applies when the model fails
  (`failed`), times out (`timeout`) or is not available (`unavailable`, for example without
  `GEMINI_API_KEY`).
- `drafts/model.py` is the model interface. `drafts/gemini.py` is the real client: the
  `generateContent` API of Google Gemini. It reads the key from `GEMINI_API_KEY` at each call
  and sends it only in the header `x-goog-api-key`. `DRAFT_MODEL` selects the model (default
  `gemini-3.8-flash`). The client does not follow a redirect: a redirect gives the template draft
  (`failed`). The cost limit of one request is `MAX_OUTPUT_TOKENS` (with the thought tokens of
  the model) and `TIMEOUT_SECONDS` (for the full request, also a slow body).
- The tests use a model stub or a local HTTP stub of the Gemini API, never the paid model. The
  optional live check `tests/gemini_live.py` makes one real request for each language. Pytest
  does not find it alone. Run it by its path with `GEMINI_API_KEY` set (see step 11 of
  docs/deploy.md); without the key it skips.
- `drafts/prompt.py` has the prompt and `PROMPT_VERSION`. Change the version with each change of
  the prompt, of the schema or of the templates.
- The only tool on the allowlist is `draft_model`. The facts go to the model only as JSON data,
  and the evidence file name does not go. No text in the facts can start a tool or an action.
- The API starts the job (`POST /shelters/{shelter_id}/campaigns/{campaign_id}/draft`, see
  docs/authz.md) and reads its state. The kind, the node, the tries and the deadline (30 seconds)
  are in `services/api/app/shelter_campaigns/draft_contract.py`, the one source for both.
- `data["draft"]` has `parts` (title, story, need), `template`, `source` (`model` or
  `template`), `fallback` (null or the code), `prompt_version`, `model` (null when no model was
  called) and `tokens`.

## The Share kit workflow (B-139)

`workflows/share_kit/` has the workflow `share_kit` for one published campaign. Its input is
`{"locale": "en" or "ms", "facts": {...}, "links": {"en": url, "ms": url}}`: the language of the
shelter, the approved facts (`ShareFacts` of `services/api`: the animal name, the species, the care
need and the target, never the evidence) and the campaign page in each language. Its output is `data["share_kit"]`: 6 post texts that the shelter copies and posts.

- It uses the method of the draft workflow. The model only selects one id of the fixed templates
  in `share_kit/templates.py` for each network (facebook, instagram, tiktok). Code fills the
  template in en and ms with the facts as values. Thus a text has only the approved facts (#2132).
- `share_kit/validate.py` accepts only `{"facebook": id, "instagram": id, "tiktok": id}` with a
  known id of each network. Each other reply (a new fact, an extra or duplicate key, an unknown
  id) gives the `standard` template of each network (`rejected`). A model error gives `failed`,
  `timeout` or `unavailable`, as in the draft workflow.
- It calls the same tool `draft_model` (the same Gemini client); it is the only tool on its
  allowlist. Only the facts go to the model, as JSON data; the links do not go.
- Each text has its campaign link with the source tag of its network (`?src=facebook`,
  `?src=instagram`, `?src=tiktok`). The other query values and the fragment of the link stay.
- Each item of `texts` has `network`, `locale`, `text`, `link`, `template`, `source` (`model` or
  `template`) and `fallback` (null or the code). The texts in the language of the shelter come
  first. The record also has `prompt_version`, `model` and `tokens`.
- The kind, the node, the tries, the deadline (30 seconds) and the idempotency key are in
  `services/api/app/shelter_campaigns/share_kit_contract.py`.
- The API starts the job and reads its texts (`GET /shelters/{shelter_id}/campaigns/{campaign_id}/share-kit`,
  see docs/authz.md). `?retry=true` puts a failed job back in the queue, in the same row: it keeps
  `attempts` (the ownership token) and gives `MAX_ATTEMPTS` new tries.

## The campaign translation workflow (B-66)

`workflows/translations/` has the workflow `campaign_translation`. The send of a campaign to the
moderator adds the job (`services/api/app/shelter_campaigns/translations.py`). Its input is
`{"campaign_id", "locale", "parts"}`: the sent title, story and need in `en` or `ms`. The contract
(kind, node, tries, deadline of 5 minutes) is `services/api/app/shelter_campaigns/translation_contract.py`.

- The model translates the parts to the other language (#3242). The tool is `translation_model`,
  the same Gemini client as the draft (no redirects, the key only from `GEMINI_API_KEY`), with
  `MAX_OUTPUT_TOKENS` 4096 and a timeout of 20 seconds. The parts go to the model as JSON data.
- `translations/check.py` is the fact check (#2132), with the word lists in
  `translations/lists.py`. It refuses a reply with the wrong structure (not the JSON of title,
  story and need; an empty part; a part longer than 1,000 characters), a reply that repeats all
  three source parts, and a part that is not in the target language (a part with only names,
  codes or amounts is permitted). The rules know a language only by the words of `LANGUAGE_WORDS`.
  They do not refuse a part with none of these words ("Haiwan tidur."): then the meaning check must
  confirm the target language. Do not add a word to `LANGUAGE_WORDS` to repair a refused
  translation. A capital word of the list counts too ("The haiwan tidur." is refused). A known
  limit: a name with such a word ("Sukarelawan suka The Dog House.") can refuse a good translation.
  Only the role of a team card does not count the words of the source names. The check splits each
  source part and its translation into claims, at the end of a sentence and at a conjunction ("and",
  "dan"). A conjunction inside a word with
  hyphens ("black-and-white") does not split a claim. The check refuses a translation with an
  other number of claims, or with a claim that adds a fact to its source claim: a new number, an other known place (in any letter case; a city is not its state),
  a word with a capital letter inside a sentence that is not in the source claim and not a common
  word (a new name), an other medical fact or a medical fact with an other negation before it, or
  an other number of negations. A good translation that the check cannot confirm is refused too.
  A known limit: a word with hyphens on one side, and separate words with a conjunction on the other
  side, can give different numbers of claims ("black-and-white cats" and "kucing hitam dan putih").
  When the numbers differ, the check refuses the translation. Without a dictionary, the rules cannot
  separate this from an added claim ("kucing hitam dan anjing").
- The rules find only the words of their lists. Thus, after the rules pass, a second call of the
  model checks the meaning and the target language: it gets the source and the translation as JSON
  data. The prompt permits `true` only when each part is in the target language and the source
  supports each claim. When the request has no `first_words`, the model must reply exactly `{"all_supported": true}`. Each other reply
  refuses the translation (`rejected`), and a failure of this call gives its code. The two calls take
  a maximum of 2 x 20 seconds, less than the lease of 1 minute.
- The first word of a sentence always has a capital letter. Thus the rules cannot know if it is a
  name: "Volunteers" to "Sukarelawan" is good, but "Hope" to "Harapan" changes a name. When such a
  word is not in the source claim and not a common word, `translations/first_words.py` adds it to
  the meaning check, with its claim and its source claim. The reply then must be
  `{"all_supported": true, "first_words": [...]}`, with one entry for each word in the same
  sequence: `{"position", "word", "source_word", "is_name"}`. The check accepts a word only when
  `is_name` is false and `source_word` is a word of the source claim that can be ordinary (in lower
  case, or the first word of its sentence). Each other reply, also a reply without the entry,
  refuses the translation. A sentence also starts after a colon and after a list mark ("- ",
  "1) "). A word after an abbreviation or an initial ("Dr. Tan", "Kg. Baru", "A. Lee"), after a
  semicolon, or after "and" or "dan" is not a first word, so the rules refuse it alone. "Kg" and
  "KG" are always the short form of an address, and "kg" is the unit. A single capital letter is an
  initial, but not after "vitamin". No list has the ordinary words: do not add a word to `COMMON`
  to repair a refused translation. The shelter texts (B-148, `workflows/shelter_texts/`) use the
  same rule.
- A day or a month has a capital letter in the two languages ("Sunday" and "Ahad"), so it is no new
  name when the source claim has the same day or month. `translations/dates.py` has the rules, and
  `DAYS` and `MONTHS` in `translations/lists.py` have the words. The days of the claim must be in
  the source claim in the same sequence, and the months too. Thus an other day or month is refused,
  also as the first word of a sentence. Two days that change places ("Monday to Friday" and "Jumaat
  hingga Isnin") are refused, also when the meaning is the same. The rules cannot know if "Mei" is a
  month or a person. Thus each new day or month is in `first_words` of the meaning check, and its
  `source_word` must be the same day or month. It has no question only when each source word that it
  can translate has the same letters: "in April" is no proof for a person April. A "may" or "march"
  in lower case is a question too, because it can be a new month. "May" and "March" are ordinary
  words too, in lower case and as a first word. Small patterns read the clear uses ("May we help?"
  and "open in may."). An unclear use is no proof: a "may" in lower case in the source is no month.
  In the translation, an unclear use is an ordinary word only when the claim has all the days and
  months of the source without it. A first "May" before an other word than a name or a pronoun ("May
  visits") is ordinary only when the source claim has no day and no month. An ordinary first word
  has the rule of a first word above. A name that keeps its letters can change its place, but only
  when it is no clear date in the two texts and needs no question. "April", "September" and
  "November" are the same in the two languages, so they always count in the sequence. All other
  words count in the sequence: the safe result. A known limit: when the letters are the same and the
  rules can read the use in no text, the word has no question ("We love April"). A question would
  refuse each correct text with an animal called April. Short forms such as "Mon" are not in the
  lists, so the check refuses them.
- `data["translation"]` has `parts` (the checked parts, or null), `error` (null, `rejected`,
  `failed`, `timeout` or `unavailable`), `prompt_version`, `model` and `tokens` (of both calls).
- The `save` of the node adds the checked parts to `name`, `story` and `purpose` of a campaign in
  review, in the transaction of the checkpoint. The save runs first and locks the campaign; then
  the checkpoint checks the lease and the deadline with the time of the check
  (`clock_timestamp()`). When the job does not continue or succeed, the save rolls back. When the
  save does not change exactly one campaign, the transaction rolls back and the try fails. When the model fails or the check refuses, the campaign keeps only the original
  text.
- The tests use a model stub, never the paid model.

## Run the worker

PostgreSQL must run, and `DATABASE_URL` must be in the environment, with the newest schema (see
"API database" in the README at the root). From `services/workflows`:

```sh
uv sync
PYTHONPATH=../api uv run python -m workflows
```

`PYTHONPATH=../api` is necessary, because the worker uses the models of `services/api`. Push
Ctrl+C to stop the worker. A job that it did not finish continues in the next worker after the
lease ends.

## Run the tests

The tests make a new database for each test on the `DATABASE_URL` server, with the migrations of
`services/api`, and delete it after the test. Without `DATABASE_URL` the tests skip, but in CI
they fail. From `services/workflows`:

```sh
uv run ruff check
uv run ruff format --check
uv run mypy
uv run pytest
```
