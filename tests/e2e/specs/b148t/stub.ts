import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { sql } from "../b28/db";

// The files of the model stub (tests/e2e/shelterStub.py).
const dir = `/tmp/pawkind-e2e-${process.env.E2E_PORT_BASE ?? "11000"}-b148t`;

/** Removes the requests and the release of an earlier test. */
export const clearStub = () => rmSync(dir, { recursive: true, force: true });

/** Lets the held replies ("late") go. */
export function release() {
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/release`, "");
}

/** The complete requests that the model got: the system text, the user text and the schema, one JSON line each. */
export const modelRequests = () =>
  existsSync(`${dir}/requests.jsonl`) ? readFileSync(`${dir}/requests.jsonl`, "utf8").trim().split("\n") : [];

/** The state and the error of the translation job of a save with exactly these parts. */
const jobs = (shelter: string, parts: object) =>
  sql(
    `SELECT w.state, w.data->'translation'->>'error' FROM workflow_runs w JOIN shelters s ON s.id = w.shelter_id
     WHERE s.slug = :shelter AND w.kind = 'shelter_text_translation' AND w.data->'parts' = CAST(:parts AS jsonb)`,
    { shelter, parts: JSON.stringify(parts) },
  );

/** Waits until the one job of this save is done, with each error or none. */
export const expectDone = (shelter: string, parts: object) =>
  expect
    .poll(() => jobs(shelter, parts).map(([state]) => state), { timeout: 20_000, message: "the job is done" })
    .toEqual(["succeeded"]);

/** Waits until the one job of this save has this state and this error. */
export const expectJob = (shelter: string, parts: object, state: string, error: string | null) =>
  expect.poll(() => jobs(shelter, parts), { timeout: 20_000, message: "the translation job" }).toEqual([[state, error]]);
