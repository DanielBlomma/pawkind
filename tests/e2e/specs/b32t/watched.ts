import { expect, type Browser } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { logIn, type Loc } from "../b19/login";
import { campaign } from "../b32/donor";
import { provenanceLines } from "../b32/provenance";
import { consoleErrors } from "../consoleErrors";

/** A second page in a context of its own (axe needs it), with the same console check as the test page (#2414). */
export async function watchedPage(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  const errors = consoleErrors(page);
  return { page, noErrors: () => expect(errors()).toEqual([]) };
}

/** The update texts on the campaign page of Bella, as a donor without login sees them. */
export async function donorSees(browser: Browser, locale: string) {
  const { page, noErrors } = await watchedPage(browser);
  await page.goto(`/${locale}/campaigns/${campaign}`);
  const items = await page.locator(".campaign-updates .campaign-update-text").allTextContents();
  noErrors();
  await page.context().close();
  return items;
}

/** The history lines that a new member of the shelter sees on the page of the path. */
export async function memberSees(browser: Browser, shelter: string, locale: Loc, path: string) {
  const { page, noErrors } = await watchedPage(browser);
  await logIn(page, makeMember(shelter), locale);
  await page.goto(path);
  const lines = await provenanceLines(page, locale);
  noErrors();
  await page.context().close();
  return lines;
}
