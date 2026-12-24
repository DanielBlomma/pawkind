import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { saveInApi } from "../b22/steps";
import { axeInEachTheme } from "../b62/axe";
import { translationJob } from "../b66/db";
import { writeParts } from "./stub";

/** A second campaign of the shelter (it has a place now): the text, the send, and the end of the job with error. */
export async function sendSecond(page: Page, locale: Loc, title: string, error: string) {
  const id = await saveInApi(page, locale);
  await writeParts(page, locale, title);
  await page.getByRole("main").getByRole("button", { name: texts[locale].DraftEditor.send }).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", error]]);
  return id;
}

/** axe in each theme on the page of each campaign, in en and in ms. */
export async function axePages(page: Page, ids: string[]) {
  for (const id of ids) {
    for (const locale of ["en", "ms"]) {
      await page.goto(`/${locale}/campaigns/${id}`);
      await axeInEachTheme(page);
    }
  }
}
