import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { openDraft } from "../b13t";
import { toPreview } from "../b14u";

/** The card of the demo campaign Luna on the demo shelter dashboard. */
export const lunaCard = (page: Page) => page.getByRole("main").getByRole("listitem").filter({ hasText: "Luna" });

export const resetButton = (page: Page, locale: Loc) =>
  page.getByRole("main").getByRole("button", { name: texts[locale].Shelter.reset });

/** The demo update of Milo on the dashboard. */
export const updateOnDashboard = (page: Page, text: string) => page.getByRole("main").getByText(text, { exact: true });

/** The demo moderator queue comes in plan-b181 T2: until then the test writes its decision. */
export async function rejectAll(page: Page, reason: string) {
  await page.evaluate((text) => {
    const data = JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}");
    for (const item of data.campaigns) Object.assign(item, { status: "rejected", reason: text, reasonLocale: "en" });
    localStorage.setItem("pawkind-demo", JSON.stringify(data));
  }, reason);
  await page.reload();
}

/** The demo shelter makes Luna and sends it to the demo moderator; the dashboard opens. */
export async function sendCampaign(page: Page, locale: Loc) {
  const main = page.getByRole("main");
  await openDraft(page, locale);
  await main.getByRole("button", { name: texts[locale].DraftEditor.preview }).click();
  await main.getByRole("button", { name: texts[locale].DraftEditor.send }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
}

/** The demo shelter sends an update of Milo to the demo moderator, then the dashboard opens. */
export async function sendUpdate(page: Page, locale: Loc, text: string) {
  await toPreview(page, locale, text);
  await page.getByRole("main").getByRole("button", { name: texts[locale].Update.send }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
}
