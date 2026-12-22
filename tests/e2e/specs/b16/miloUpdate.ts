import { expect, type Page } from "@playwright/test";

import { card } from "../b14";
import { messages, type Locale } from "../campaignText";
import type { Input } from "./input";
import { journeyText } from "./journeyText";

/** TS-2, the end: from the dashboard, publish an update of Milo and see it on the campaign page. */
export async function miloUpdate(page: Page, use: Input, locale: Locale) {
  const { Shelter, Update } = messages(locale);
  const main = page.getByRole("main");
  // A new campaign is a preview only (#2366), so the update goes to a published demo campaign.
  const text = "Milo had a check-up. Thank you, donors!";
  await use.press(card(page, journeyText[locale].milo).getByRole("link", { name: Shelter.writeUpdate }));
  await use.write(main.getByLabel(Update.textLabel), text);
  await use.press(main.getByRole("button", { name: Update.preview }));
  await use.press(main.getByRole("button", { name: Update.publish }));
  await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines#updates`);
  await expect(main.locator(".campaign-updates > li").first().locator("p")).toHaveText(text);
}
