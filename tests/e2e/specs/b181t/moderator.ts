import { expect, type Browser, type Page } from "@playwright/test";

import { expectDemo } from "../b118t/demo";
import { texts, type Loc } from "../b19/login";

const main = (page: Page) => page.getByRole("main");

/** The queue item of the sent campaign Luna: its heading has the animal name. */
export const lunaItem = (page: Page) =>
  main(page).locator("li.moderation-item").filter({ has: page.getByRole("heading", { level: 3, name: /Luna/ }) });

/** The queue item of the sent update with this text. */
export const updateItem = (page: Page, text: string) =>
  main(page).locator("li.moderation-item").filter({ has: page.getByText(text, { exact: true }) });

/** Opens the demo queue and waits for the items of the demo store, which the browser adds after the load. */
export async function openQueue(page: Page, locale: Loc) {
  await page.goto(`/${locale}/moderation/demo`);
  await expect(lunaItem(page).getByRole("button", { name: texts[locale].Moderation.approve })).toBeEnabled();
}

/** The demo moderator rejects Luna with the reason, then the demo shelter opens its dashboard. */
export async function rejectLuna(page: Page, locale: Loc, reason: string) {
  const t = texts[locale].Moderation;
  await openQueue(page, locale);
  await lunaItem(page).getByLabel(t.reasonLabel).fill(reason);
  await lunaItem(page).getByRole("button", { name: t.reject }).click();
  await expect(lunaItem(page)).toHaveCount(0);
  await page.goto(`/${locale}/shelters/demo`);
}

/** The demo queue of a second browser has only the four fixed items (criterion 5). */
export async function expectOtherQueue(browser: Browser, baseURL: string | undefined, locale: Loc) {
  const other = await browser.newContext({ baseURL });
  const page = await other.newPage();
  await page.goto(`/${locale}/moderation/demo`);
  await expectDemo(page, locale);
  await other.close();
}
