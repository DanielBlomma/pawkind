import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const code = `
import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text(sys.argv[1]))
`;

/** Runs one SQL statement of the test on the database of the API. */
export const sql = (statement: string) => execFileSync("uv", ["run", "python", "-c", code, statement], { cwd: api, stdio: "pipe" });
