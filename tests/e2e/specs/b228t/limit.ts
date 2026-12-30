import { randomUUID } from "node:crypto";

import { expect, test, type Browser, type Page } from "@playwright/test";

import { consoleErrors } from "../consoleErrors";
import { picture, timedVisit } from "./visit";

/** readTimeoutMs of apps/web/lib/apiGet.ts. For a run on the code before B-228, set it to 5000. */
const limitMs = Number(process.env.B228_LIMIT_MS ?? 20_000);
/** The time to make and show the pages of all visits after the limit. */
const showMs = 3000;

type Viewport = { width: number; height: number };
/** check examines the errors of the page, and name is the name of the picture. */
type Visit = { path: string; viewport: Viewport; name: string; check: (page: Page) => Promise<void> };
const cookie = () => ({ name: "pawkind_session", value: randomUUID(), domain: "127.0.0.1", path: "/" });

/**
 * The API never answers: the visits start together, and each page shows its errors after one limit, not before and not
 * later. Each visit has its own context, because Chromium holds a second request for the same URL in one context.
 * With a session cookie, the header also reads the account from the API.
 */
export async function expectOneLimit(browser: Browser, visits: Visit[], session: boolean) {
  const waits = visits.map(async ({ path, viewport, name, check }) => {
    const context = await browser.newContext({ viewport, baseURL: test.info().project.use.baseURL });
    if (session) await context.addCookies([cookie()]);
    const page = await context.newPage();
    const errors = consoleErrors(page);
    const waited = await timedVisit(page, path, () => check(page));
    await picture(page, name);
    expect(errors()).toEqual([]);
    await context.close();
    return { path: `${path} at ${viewport.width}`, waited };
  });
  const times = await Promise.all(waits);
  console.info(times.map(({ path, waited }) => `${path}: ${waited} ms`).join("\n"));
  expect(times.filter(({ waited }) => waited < limitMs || waited > limitMs + showMs)).toEqual([]);
}
