import { expect, type Browser, type Locator } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { texts, type Loc } from "../b19/login";
import { call, cookieOf } from "../b22t/api";
import { logInModerator } from "../b26/moderator";
import { consoleErrors } from "../consoleErrors";
import type { File } from "./steps";

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A moderator (default: a new one) in a new browser context, on the review queue. Call errors() at the end. */
export async function moderator(browser: Browser, locale: Loc, account = makeMember(null)) {
  const page = await (await browser.newContext()).newPage();
  const errors = consoleErrors(page);
  await logInModerator(page, locale, account);
  return { page, errors, cookie: await cookieOf(page.context()) };
}

/** The one evidence line of a file, as the queue shows it in the locale. The date can be any text. */
export function line(locale: Loc, file: File) {
  const [before, after] = texts[locale].Moderation.evidenceFile.replace("{type}", file.mimeType).split("{date}");
  return new RegExp(`^${escape(before)}.+${escape(after.replace("{uri}", file.name))}$`);
}

/** The queue item shows this file one time and no other file. */
export async function showsOnly(item: Locator, locale: Loc, file: File) {
  await expect(item.locator(".moderation-evidence .moderation-text")).toHaveText([line(locale, file)]);
}

/** The evidence of the campaign in GET /moderation/queue, as [uri, type] pairs. */
export async function queueFiles(cookie: string, id: string) {
  const { status, body } = await call(cookie, "/moderation/queue");
  expect(status).toBe(200);
  const campaign = body.campaigns.find((c: { id: string }) => c.id === id);
  return campaign.evidence.map((e: { uri: string; content_type: string }) => [e.uri, e.content_type]);
}
