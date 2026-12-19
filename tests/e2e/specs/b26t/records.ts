import { execFileSync } from "node:child_process";

import { request } from "@playwright/test";

import type { Account } from "../b19/accounts";
import { api } from "../b26/db/campaigns";

const apiDir = new URL("../../../../services/api", import.meta.url).pathname;
const script = new URL("./records.py", import.meta.url).pathname;
type Kind = "shelter" | "campaign";
function run(command: string, input: object) {
  const env = { ...process.env, PYTHONPATH: apiDir };
  const options = { cwd: apiDir, env, input: JSON.stringify(input), encoding: "utf8" } as const;
  return JSON.parse(execFileSync("uv", ["run", "python", script, command], options));
}

export type Event = {
  action: string;
  target_type: string;
  moderator: string | null;
  by_member: boolean;
  reason: string | null;
  own_tenant: boolean;
};

/** The AuditEvent rows of a shelter (by name) or a campaign (by slug), oldest first, with the reason. */
export const events = (kind: Kind, name: string): Event[] => run("events", { kind, name });

type State = { id: string; status: string; reports: number; open: number };
/** The status, the id (slug) and the report counts of a shelter (by name) or a campaign (by slug). */
export const state = (kind: Kind, name: string): State => run("state", { kind, name });

/** A trigger: the INSERT of an AuditEvent (shelter, campaign) or of a report fails, so the API gives 500. */
export const fault = (what: Kind | "report", name: string, on: boolean) => run("fault", { what, name, on });

/** The session cookie of an API login, from a request context of its own (no shared jar). */
export async function sessionOf(account: Account) {
  const own = await request.newContext();
  const answer = await own.post(`${api}/auth/login`, { data: account });
  const token = /pawkind_session=([^;]+)/.exec(answer.headers()["set-cookie"] ?? "")?.[1];
  await own.dispose();
  if (!token) throw new Error(`No session: ${answer.status()}`);
  return { Cookie: `pawkind_session=${token}` };
}
