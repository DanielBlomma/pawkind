import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const code = `
import os
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    print(c.execute(text("SELECT count(*) FROM donation_simulations")).scalar())
`;

/** The number of all donation records in the database of the API. The donation specs run with one worker. */
export const allRecords = () => Number(execFileSync("uv", ["run", "python", "-c", code], { cwd: api }).toString());
