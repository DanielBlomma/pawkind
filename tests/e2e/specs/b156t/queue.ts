import { readFile } from "node:fs/promises";

import { expect, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { texts, type Loc } from "../b19/login";
import type { File } from "../b156/steps";
import { fill } from "../b66/public";
import { showsOnly } from "../b83t/queue";

/** The link to the evidence file in an item of the review queue, by the name that a screen reader gives. */
export function fileLink(item: Locator, locale: Loc, title: string, type: string) {
  const name = fill(texts[locale].Moderation.evidenceLink.replace(/<\/?n>/g, ""), { name: title, type });
  return item.getByRole("link", { name, exact: true });
}

const place = (page: Page) => page.evaluate(() => [location.href, scrollY]);

/** The file that this action on the link downloads. The queue stays open at the same place. */
export async function downloaded(page: Page, link: Locator, action: () => Promise<void>) {
  await link.scrollIntoViewIfNeeded();
  const before = await place(page);
  const [download] = await Promise.all([page.waitForEvent("download"), action()]);
  expect(await download.failure()).toBeNull();
  expect(await place(page)).toEqual(before);
  expect(page.context().pages()).toHaveLength(1);
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
}

/** The user sees the file name of the shelter as text. The script text of the name makes no element. */
export async function showsNameAsText(item: Locator, locale: Loc, file: File) {
  await showsOnly(item, locale, file);
  await expectSeen(item.locator(".moderation-evidence .moderation-text"));
  await expect(item.locator("img")).toHaveCount(0);
}
