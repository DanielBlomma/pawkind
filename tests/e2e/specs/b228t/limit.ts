import { randomUUID } from "node:crypto";

import { expect, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";

/** readTimeoutMs of apps/web/lib/apiGet.ts. For a run on the code before B-228, set it to 5000. */
const limitMs = Number(process.env.B228_LIMIT_MS ?? 20_000);
/** The latest time: one limit, and the time to make and show the page. */
const latestMs = limitMs + 3000;

/** The browser has a session cookie, so the header also reads the account from the API. */
export const addSession = (page: Page) =>
  page.context().addCookies([{ name: "pawkind_session", value: randomUUID(), domain: "127.0.0.1", path: "/" }]);

/**
 * The API never answers: each of the errors and buttons of the page shows after one limit, not before and not later. The
 * API must have each of the reads, and must answer none.
 */
export async function expectOneLimit(page: Page, path: string, shown: Locator[], api: { log: string[] }, reads: string[]) {
  const begin = Date.now();
  await page.goto(path, { waitUntil: "commit" });
  const times = await Promise.all(
    shown.map(async (item) => {
      await expectSeen(item, latestMs);
      return Date.now() - begin;
    }),
  );
  console.info(`${path}: ${times.join(", ")} ms`);
  expect(Math.min(...times), "no error before the limit").toBeGreaterThanOrEqual(limitMs);
  expect(Math.max(...times), "no error later than one limit").toBeLessThanOrEqual(latestMs);
  expect(api.log).toEqual(expect.arrayContaining(reads.map((read) => `GET ${read} silent`)));
  expect(api.log.filter((read) => !read.endsWith(" silent"))).toEqual([]);
}
