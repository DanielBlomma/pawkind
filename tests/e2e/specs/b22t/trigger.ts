import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;
const run = `import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text(sys.argv[1]))`;

function sql(statement: string) {
  execFileSync("uv", ["run", "python", "-c", run, statement], { cwd: api, encoding: "utf8" });
}

/**
 * A trigger on TABLE that fails each INSERT where WHERE is true, only for the rows of one test. With wait, it first
 * sleeps for that number of seconds: longer than the 5 s timeout of the web app, so the API does not answer in time.
 */
export function failInserts(name: string, table: string, where: string, wait = 0) {
  sql(`CREATE FUNCTION ${name}() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF ${where} THEN PERFORM pg_sleep(${wait}); RAISE EXCEPTION 'b22t test error'; END IF;
      RETURN NEW;
    END $$`);
  sql(`CREATE TRIGGER ${name} BEFORE INSERT ON ${table} FOR EACH ROW EXECUTE FUNCTION ${name}()`);
}

export function dropTrigger(name: string, table: string) {
  sql(`DROP TRIGGER IF EXISTS ${name} ON ${table}`);
  sql(`DROP FUNCTION IF EXISTS ${name}()`);
}
