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
- `workflows/demo.py`: the demo workflow. The node `work` fails on purpose up to
  `data["fail_attempts"]` tries.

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
