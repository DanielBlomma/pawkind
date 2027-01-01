import { expect, type Page } from "@playwright/test";

import { locales, type Loc } from "../b12t";
import { test } from "../consoleErrors";
import { expectNotSaved, failFirstSave } from "./flow";
import { recordRequests } from "./proxy";
import { expectStep3 } from "./screen";
import { expectOnlyPhoto, leaks } from "./sent";
import { facts, typed } from "./words";

const portOf = (locale: Loc) => Number(process.env.E2E_PORT_BASE ?? 11000) + 30 + locales.indexOf(locale);

/** A failed first save, a reload, a new story and a second reload. */
async function work(page: Page, locale: Loc) {
  const story = `${typed[locale].story} 2`;
  const { field } = await failFirstSave(page, locale);
  await page.reload();
  await expectNotSaved(page, locale);
  await field("story").fill(story);
  await page.reload();
  await expectStep3(page, locale, story);
  await expectNotSaved(page, locale);
  await page.waitForLoadState("networkidle");
}

for (const locale of locales) {
  const { title, story, need } = typed[locale];
  const words = [...Object.values(facts), "41735", "vet.pdf", title, story, need];

  test(`${locale}: no request has the facts or the text of the unsaved campaign`, async ({ browser }) => {
    const app = `http://127.0.0.1:${portOf(locale)}`;
    const { sent, close } = await recordRequests(portOf(locale));
    const context = await browser.newContext({ baseURL: app });
    const all: string[] = [];
    context.on("request", (request) => all.push(request.url()));
    await work(await context.newPage(), locale);
    expect(leaks(sent, words)).toEqual([]);
    expect(all.filter((url) => !url.startsWith(app) && !url.startsWith("data:"))).toEqual([]);
    expectOnlyPhoto(sent);

    // The check finds the story in a URL and in a body.
    await context.request.get(`/en?text=${encodeURIComponent(story)}`);
    await context.request.post("/en/leak", { data: { story } });
    expect(leaks(sent, words)).toHaveLength(2);
    await context.close();
    close();
  });
}
