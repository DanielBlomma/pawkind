import { expect, type Page } from "@playwright/test";

import { messages, type Locale } from "../campaignText";

/** The impact view shows the label "Illustrative" and the simulated amount of each selected campaign. */
export async function impact(page: Page, picks: string[][], locale: Locale) {
  const main = page.getByRole("main");
  await expect(page).toHaveURL(`/${locale}/sponsors/dashboard`);
  await expect(main).toContainText(messages(locale).Sponsors.illustrativeLabel);
  const cards = main.locator("li");
  await expect(cards.getByRole("heading", { level: 2 })).toHaveText(picks.map(([name]) => name));
  for (const [name] of picks) await expect(cards.filter({ hasText: name }).locator("dd").first()).toHaveText("RM 250");
}
