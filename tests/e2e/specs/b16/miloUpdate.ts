import { expect, type Page } from "@playwright/test";

import { card } from "../b14";
import { messages, type Locale } from "../campaignText";
import type { Input } from "./input";
import { journeyText } from "./journeyText";

/** TS-2, the end: from the dashboard, send an update of Milo to the moderator and see it wait for review. */
export async function miloUpdate(page: Page, use: Input, locale: Locale) {
  const { Shelter, Update } = messages(locale);
  const main = page.getByRole("main");
  // A new campaign has no update link, so the update goes to a published demo campaign.
  const text = "Milo had a check-up. Thank you, donors!";
  await use.press(card(page, journeyText[locale].milo).getByRole("link", { name: Shelter.writeUpdate }));
  await use.write(main.getByLabel(Update.textLabel), text);
  await use.press(main.getByRole("button", { name: Update.preview }));
  await use.press(main.getByRole("button", { name: Update.send }));
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  const update = card(page, journeyText[locale].milo).locator(".demo-updates > li").first();
  await expect(update).toContainText(text);
  await expect(update).toContainText(Shelter.status.waiting);
}
