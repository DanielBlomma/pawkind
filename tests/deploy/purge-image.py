"""B-236: the exact container command of the daily purge, in the real API image, with a real PostgreSQL.

purge-steps.py tests the steps of the job with a fake gcloud. This test runs what the last step starts, with the same
settings and a database socket in /cloudsql, as on Cloud Run. It proves that the command deletes only the old visit
events, runs no migration, loads no demo data, and does not pass when the database fails.
Docker must run. The database uses the port E2E_PORT_BASE + 50. Run from the repo root:
  PYTHONPATH=services/api uv run --project services/api --with pyyaml python tests/deploy/purge-image.py
"""

import os
import shlex
import subprocess
import sys
import time
import uuid
from datetime import UTC, datetime, timedelta
from pathlib import Path

import yaml
from sqlalchemy import create_engine, make_url, text
from sqlalchemy.orm import Session

from tests.db.test_purge_command import add_events, add_other_rows, all_rows

flow = yaml.safe_load(Path(".github/workflows/deploy.yml").read_text(encoding="utf-8"))
job = flow["jobs"].get("purge") or sys.exit("FAIL deploy.yml has no job purge")
RUN = uuid.uuid4().hex[:8]
IMAGE, DB, SOCKET = f"tester-b236-api:{RUN}", f"tester-b236-pg-{RUN}", f"tester-b236-socket-{RUN}"
LOGIN = uuid.uuid4().hex
PORT = int(os.environ["E2E_PORT_BASE"]) + 50
# A demo campaign that the seed makes again.
SEED_ROW = "milo-vaccines"
KEPT_EVENTS = ["before-the-limit", "future", "now"]


def docker(*args, check=True, timeout=None, login=LOGIN):
    """Docker reads the password from its environment, thus no command and no failure report shows it."""
    env = {**os.environ, "PGPASSWORD": login, "POSTGRES_PASSWORD": login}
    return subprocess.run(["docker", *args], check=check, capture_output=True, text=True, timeout=timeout, env=env)


def job_settings():
    """The container command, the environment and the Cloud SQL name that the last step of the job gives to gcloud."""
    env = {"PATH": os.environ["PATH"], "PROJECT_ID": "proj-x", "REGION": flow["env"]["REGION"], "API_IMAGE": IMAGE}
    script = "gcloud() { printf '%s\\n' \"$@\"; }\n" + job["steps"][-1]["run"]
    words = subprocess.run(["bash", "-e", "-c", script], env=env, check=True, capture_output=True, text=True)
    words = words.stdout.splitlines()
    args = next(w for w in words if w.startswith("--args=")).removeprefix("--args=")
    value = {w: words[i + 1] for i, w in enumerate(words[:-1]) if w.startswith("--")}
    return [value["--command"], *args.split(",")], value["--set-env-vars"].split(","), value["--set-cloudsql-instances"]


COMMAND, SETTINGS, CONNECTION = job_settings()


def in_image(command, login=LOGIN, timeout=None):
    """Runs a command in the API image as Cloud Run does: --command replaces the entrypoint."""
    env = [part for value in (*SETTINGS, "PGPASSWORD") for part in ("-e", value)]
    socket = f"type=volume,source={SOCKET},target=/cloudsql/{CONNECTION}"
    name = f"{DB}-run"
    try:
        return docker("run", "--rm", "--name", name, "--network", "none", "--mount", socket, *env, "--entrypoint",
                      command[0], IMAGE, *command[1:], check=False, timeout=timeout, login=login)
    finally:
        docker("rm", "-f", name, check=False)


def wait_for_database():
    for _ in range(60):
        if docker("exec", DB, "pg_isready", "-h", "127.0.0.1", check=False).returncode == 0:
            return
        time.sleep(1)
    sys.exit("FAIL the test database did not start")


def start_database():
    docker("run", "-d", "--name", DB, "-p", f"127.0.0.1:{PORT}:5432", "-v", f"{SOCKET}:/var/run/postgresql",
           "-e", "POSTGRES_USER=pawkind", "-e", "POSTGRES_PASSWORD",
           "-e", "POSTGRES_INITDB_ARGS=--auth-local=scram-sha-256", "postgres:16")
    wait_for_database()


def snapshot(engine):
    with engine.connect() as connection:
        return all_rows(connection)


def prepare(engine):
    """Rows in each table, events on the two sides of the limit, and traces that a seed or a migration would change."""
    now = datetime.now(UTC)
    with Session(engine) as session, session.begin():
        add_other_rows(session, now - timedelta(days=60))
        add_events(session, now)
        session.execute(text("UPDATE campaigns SET slug = 'changed-by-the-test' WHERE slug = :slug"), {"slug": SEED_ROW})
        session.execute(text("INSERT INTO visit_events (id, session_id, kind, campaign, ua_class, is_demo, created_at)"
                             " SELECT gen_random_uuid(), session_id, kind, 'future', ua_class, is_demo, :at"
                             " FROM visit_events WHERE campaign = 'now'"), {"at": now + timedelta(days=1)})
    back = in_image(["alembic", "downgrade", "-1"])
    if back.returncode != 0:
        sys.exit(f"FAIL the schema did not go one revision back: {back.stderr}")


def report(name, good, detail=""):
    print(f"ok   {name}" if good else f"FAIL {name}\n     {detail}")
    return good


def says(result, code, output):
    return result.returncode == code and result.stdout == output


def fails(name, result, cause):
    good = result.returncode != 0 and "Deleted" not in result.stdout and cause in result.stderr
    return report(f"{name}: exit status {result.returncode}, cause: {cause}", good, result.stdout + result.stderr[-400:])


def same_but_events(before, after):
    return {k: v for k, v in before.items() if k != "visit_events"} == {
        k: v for k, v in after.items() if k != "visit_events"}


def events(rows, names):
    return [row for row in rows["visit_events"] if any(f"'{name}'" in row for name in names)]


def deletes_only_old_events(engine):
    before = snapshot(engine)
    first = in_image(COMMAND)
    after = snapshot(engine)
    second = in_image(COMMAND)
    empty = [name for name, rows in before.items() if not rows]
    return [
        report(f"each of the {len(before)} tables has a row before the run", not empty, empty),
        report("the first run deletes 2 events", says(first, 0, "Deleted 2 visit events older than 30 days.\n"), first),
        report("the 3 newer events stay, with no change", after["visit_events"] == events(before, KEPT_EVENTS)
               and len(after["visit_events"]) == 3, after["visit_events"]),
        report("no row of another table changes: no migration and no demo data", same_but_events(before, after)),
        report("the second run deletes nothing", says(second, 0, "Deleted 0 visit events older than 30 days.\n"), second),
        report("the second run changes nothing", snapshot(engine) == after),
    ]


def finds_a_migration_and_a_seed(engine):
    """The control: the script of the deploy does change the traces, thus the comparison can see it."""
    before = snapshot(engine)
    done = in_image(["/app/migrate-and-seed.sh"])
    after = snapshot(engine)
    changed = [name for name in before if before[name] != after[name]]
    good = done.returncode == 0 and {"alembic_version", "campaigns", "evidence"} <= set(changed)
    return report(f"control: migrate-and-seed.sh changes {', '.join(changed)}", good, done.stderr[-400:])


def no_answer():
    """The database takes the connection and never answers. On Cloud Run, --task-timeout then stops the task."""
    docker("kill", "--signal", "STOP", DB)
    try:
        detail = in_image(COMMAND, timeout=20)
    except subprocess.TimeoutExpired:
        detail = None
    docker("kill", "--signal", "CONT", DB)
    return report("a database that never answers: no success in 20 s", detail is None, detail)


def fails_without_a_database(engine):
    wrong = fails("a wrong database password", in_image(COMMAND, login="wrong"), "password authentication failed")
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE visit_events RENAME TO moved"))
    table = fails("no table visit_events", in_image(COMMAND), 'relation "visit_events" does not exist')
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE moved RENAME TO visit_events"))
    silent = no_answer()
    back = report("the same command passes when the database is back", in_image(COMMAND).returncode == 0)
    docker("kill", DB)
    stopped = fails("a stopped database", in_image(COMMAND), "Connection refused")
    return [wrong, table, silent, back, stopped]


def main():
    print(f"the command of the job: {shlex.join(COMMAND)}")
    docker("build", "-q", "--build-context", "workflows=services/workflows", "-t", IMAGE, "services/api")
    start_database()
    migrated = in_image(["/app/migrate-and-seed.sh"])
    if migrated.returncode != 0:
        sys.exit(f"FAIL the migration: {migrated.stderr}")
    engine = create_engine(
        make_url(f"postgresql+psycopg://pawkind@127.0.0.1:{PORT}/pawkind").set(password=LOGIN), pool_pre_ping=True)
    prepare(engine)
    results = deletes_only_old_events(engine)
    results += [finds_a_migration_and_a_seed(engine), *fails_without_a_database(engine)]
    engine.dispose()
    return all(results)


if __name__ == "__main__":
    try:
        passed = main()
    finally:
        docker("rm", "-f", "-v", DB, check=False)
        docker("volume", "rm", "-f", SOCKET, check=False)
        docker("rmi", "-f", IMAGE, check=False)
    sys.exit(0 if passed else 1)
