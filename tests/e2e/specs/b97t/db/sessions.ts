import { execFileSync } from "node:child_process";

import { test as base } from "../../consoleErrors";
import { makeMember, removeModerator, type Account } from "../../b19/accounts";
import { removeVisits } from "../../b72/db/visits";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const script = new URL("./bots.py", import.meta.url).pathname;

/** sessions: a test adds each session id here, and only their events are deleted after it. moderator: a new account. */
export const test = base.extend<{ sessions: string[]; moderator: Account }>({
  sessions: async ({}, use) => {
    const ids: string[] = [];
    await use(ids);
    if (ids.length) removeVisits(ids);
  },
  moderator: async ({}, use) => {
    const account = makeMember(null);
    await use(account);
    removeModerator(account);
  },
});

/** The slower script and the normal donor of tests/api/bots.py, one hour ago. */
export function botAndDonor(sessions: string[]): { bot: string; donor: string } {
  const env = { ...process.env, PYTHONPATH: api };
  const made = JSON.parse(execFileSync("uv", ["run", "python", script], { cwd: api, env, encoding: "utf8" }));
  sessions.push(made.bot, made.donor);
  return made;
}
