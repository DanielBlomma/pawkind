import { randomUUID } from "node:crypto";

import { expect, test, type Browser, type Page } from "@playwright/test";

import { consoleErrors } from "../consoleErrors";
import { timedVisit } from "./visit";

/** The time for the server to make the page after the last read ends. */
const renderMs = 2000;
/** The limit of a read (readTimeoutMs in apps/web/lib/apiGet.ts). Before B-228 it was 5 s. */
const limitMs = 20_000;

type Visit = { path: string; viewport: { width: number; height: number }; check: (page: Page) => Promise<void> };
const cookie = () => ({ name: "pawkind_session", value: randomUUID(), domain: "127.0.0.1", path: "/" });

/**
 * The API never answers: browsers open the pages at the same moment, and each page comes not later than one limit.
 * Each visit has its own context, because Chromium holds a second request for the same URL in one context. With a session
 * cookie, the header also reads the account from the API.
 */
export async function expectOneLimit(browser: Browser, visits: Visit[], session: boolean) {
  const waits = visits.map(async ({ path, viewport, check }) => {
    const context = await browser.newContext({ viewport, baseURL: test.info().project.use.baseURL });
    if (session) await context.addCookies([cookie()]);
    const page = await context.newPage();
    const errors = consoleErrors(page);
    const waited = await timedVisit(page, path);
    await check(page);
    expect(errors()).toEqual([]);
    await context.close();
    return { path: `${path} at ${viewport.width}`, waited };
  });
  const times = await Promise.all(waits);
  console.info(times.map(({ path, waited }) => `${path}: ${waited} ms`).join("\n"));
  expect(times.filter(({ waited }) => waited > limitMs + renderMs)).toEqual([]);
}
