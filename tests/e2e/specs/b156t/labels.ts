import { expect, type Browser, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { approvalNote, verifiedSource } from "../b156/label";
import { texts, type Loc } from "../b19/login";
import { discoverCard } from "../b66/public";
import { consoleErrors } from "../consoleErrors";

export type Label = keyof (typeof texts)["en"]["Labels"];

/** A new browser context without a login. Call errors() at the end. */
export async function donorPage(browser: Browser) {
  const donor = await (await browser.newContext()).newPage();
  return { donor, errors: consoleErrors(donor) };
}

async function expectLabels(place: Locator, locale: Loc, labels: Label[]) {
  const shown = place.locator(".campaign-label");
  await expect(shown).toHaveText(labels.map((label) => texts[locale].Labels[label]));
  for (const label of await shown.all()) await expectSeen(label);
}

/** A donor sees exactly these labels on the card of Discover, and these on the page, with the text of the source. */
export async function donorSees(page: Page, locale: Loc, id: string, card: Label[], onPage: Label[]) {
  const main = page.getByRole("main");
  await expectLabels(await discoverCard(page, locale, id), locale, card);
  await page.goto(`/${locale}/campaigns/${id}`);
  await expectLabels(main, locale, onPage);
  const verified = onPage.includes("verifiedNeed");
  await expectSeen(main.getByText((verified ? verifiedSource : approvalNote)[locale], { exact: true }));
  await expect(main.getByText((verified ? approvalNote : verifiedSource)[locale], { exact: true })).toHaveCount(0);
}
