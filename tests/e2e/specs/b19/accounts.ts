import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";

const api = new URL("../../../../services/api", import.meta.url).pathname;

// The email and the password come on stdin, so they are not in the process list.
const make = `
import json, os, sys
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from app.auth.accounts import make_account
from app.auth.passwords import normal_email
data = json.load(sys.stdin)
with Session(create_engine(os.environ["DATABASE_URL"], hide_parameters=True)) as session, session.begin():
    make_account(session, normal_email(data["email"]), data["password"], data["shelter"])
`;

export type Account = { email: string; password: string };

/** A new shelter member (the moderator for null) in the database of the API, with a random email and password. */
export function makeMember(shelter: string | null): Account {
  const account = { email: `e2e-${randomUUID()}@example.org`, password: randomBytes(18).toString("base64url") };
  const input = JSON.stringify({ ...account, shelter });
  execFileSync("uv", ["run", "python", "-c", make], { cwd: api, input, stdio: ["pipe", "pipe", "pipe"] });
  return account;
}

const remove = `
import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("DELETE FROM moderators WHERE email = :email"), {"email": sys.argv[1]})
`;

/** Removes a moderator that a test made. The database also removes its login sessions. */
export const removeModerator = ({ email }: Account) =>
  execFileSync("uv", ["run", "python", "-c", remove, email], { cwd: api, stdio: "pipe" });
