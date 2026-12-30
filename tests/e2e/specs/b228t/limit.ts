import { randomUUID } from "node:crypto";

import { expect, test, type Browser, type Page } from "@playwright/test";

import { consoleErrors } from "../consoleErrors";
import { picture, timedVisit } from "./visit";

/** readTimeoutMs of apps/web/lib/apiGet.ts. For a run on the code before B-228, set it to 5000. */
const limitMs = Number(process.env.B228_LIMIT_MS ?? 20_000);
/** The latest time: one limit, and the time to make and show the page. */
const latestMs = limitMs + 3000;

/** reads: the paths that the page reads. error: one text that check examines with the other errors. */
export type Visit = {
  path: string;
  viewport: { width: number; height: number };
  name: string;
  reads: string[];
  error: string;
  check: (page: Page) => Promise<void>;
};

/** A new context, because Chromium holds a second request for the same URL in one context. */
export async function openPage(browser: Browser, viewport: Visit["viewport"], session: boolean) {
  const context = await browser.newContext({ viewport, baseURL: test.info().project.use.baseURL });
  const cookie = { name: "pawkind_session", value: randomUUID(), domain: "127.0.0.1", path: "/" };
  if (session) await context.addCookies([cookie]);
  return context.newPage();
}

/** The API never answers: the page shows its errors after one limit, not before and not later. */
export async function expectOneLimit(page: Page, { path, name, error, check }: Visit) {
  const errors = consoleErrors(page);
  const waited = await timedVisit(page, path, async () => {
    await expect(page.getByText(error, { exact: true }).first()).toBeVisible({ timeout: latestMs });
    await check(page);
  });
  console.info(`${path} ${name}: ${waited} ms`);
  expect(waited, path).toBeGreaterThanOrEqual(limitMs);
  expect(waited, path).toBeLessThanOrEqual(latestMs);
  await picture(page, name);
  expect(errors()).toEqual([]);
}
