import { expect, type Page } from "@playwright/test";

import { locales, photo, type Loc } from "../b12t";
import { test } from "../consoleErrors";
import { expectNotSaved, failFirstSave } from "./flow";
import { leaks } from "./leaks";
import { expectOnlyPhoto, sendLeaks } from "./onlyPhoto";
import { portOf, recordRequests } from "./proxy";
import { expectStep3 } from "./screen";
import { campaignWords, typed } from "./words";

/** A failed first save with a large photo, a reload, a new story and a second reload. */
async function work(page: Page, locale: Loc) {
  const story = `${typed[locale].story} 2`;
  const { field } = await failFirstSave(page, locale, await photo(page, 1200, 900));
  await page.reload();
  await expectNotSaved(page, locale);
  await field("story").fill(story);
  await page.reload();
  await expectStep3(page, locale, story);
  await expectNotSaved(page, locale);
  await page.waitForLoadState("networkidle");
}

for (const locale of locales) {
  const { story } = typed[locale];
  const words = campaignWords(locale);

  test(`${locale}: no request has the facts or the text of the unsaved campaign`, async ({ browser }) => {
    const app = `http://127.0.0.1:${portOf(locale)}`;
    const { sent, close } = await recordRequests(portOf(locale));
    const context = await browser.newContext({ baseURL: app });
    const all: string[] = [];
    context.on("request", (request) => all.push(request.url()));
    const page = await context.newPage();
    await work(page, locale);
    expect(leaks(sent, words)).toEqual([]);
    expect(all.filter((url) => !url.startsWith(app) && !url.startsWith("data:"))).toEqual([]);
    await expectOnlyPhoto(page, locale, sent);

    await sendLeaks(context.request, story);
    expect(leaks(sent, words)).toHaveLength(6);
    await context.close();
    close();
  });
}
