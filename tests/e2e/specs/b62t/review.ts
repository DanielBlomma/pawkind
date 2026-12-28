import { execFileSync } from "node:child_process";

import { makeMember } from "../b19/accounts";

const api = new URL("../../../../services/api", import.meta.url).pathname;

/** The review command of docs/authz.md: "uv run python -m app.auth ARGS" in services/api. */
export function review(...args: string[]) {
  return execFileSync("uv", ["run", "python", "-m", "app.auth", ...args], { cwd: api, encoding: "utf8" });
}

/** The lines of "app.auth waiting" with this email of a member. */
export function waitingRows(email: string) {
  return review("waiting").split("\n").filter((row) => row.endsWith(`  ${email}`));
}

/** The id of the shelter of this email, from the list of the shelters that wait for review. */
export function waitingIdOf(email: string) {
  const [row] = waitingRows(email);
  if (!row) throw new Error(`No shelter of ${email} waits for review`);
  return row.split("  ")[0];
}

/** The documented approve command, by this moderator, or by a new one (B-26). */
export function approve(shelterId: string, moderator = makeMember(null)) {
  return review("approve", "--shelter", shelterId, "--moderator", moderator.email);
}
