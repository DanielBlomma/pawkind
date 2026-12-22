import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The texts of the demo queue (#3112) in the locale. */
export const demoTexts = (locale: Loc) => ({ m: texts[locale].Moderation, d: texts[locale].ModerationDemo });

/** The headings of the three demo items with a decision: a new shelter, a campaign in review, a reported campaign. */
export function itemNames(locale: Loc) {
  const { d } = demoTexts(locale);
  return [d.newShelter, d.review.name, d.reported.name];
}

/** The four demo items show: the three items with a decision, and the flagged session with its reason. */
export async function expectFourItems(page: Page, locale: Loc) {
  const main = page.getByRole("main");
  const { m, d } = demoTexts(locale);
  await expect(main.locator("li.moderation-item h3")).toHaveText(itemNames(locale));
  await expect(main.locator("li.moderation-flagged h3")).toHaveText(
    m.flagged.session.replace("{session}", "demo-7f3a"),
  );
  await expect(main.locator("li.moderation-flagged")).toContainText(d.flaggedReason);
  await expect(main.locator("li.moderation-item button").first()).toBeEnabled();
}

/** Tab from the top of the page; true for each control of main that gets the focus. */
export async function tabReaches(page: Page) {
  const controls = page.locator("main textarea, main button");
  await controls.evaluateAll((all) => all.forEach((control, i) => control.setAttribute("data-k", String(i))));
  const count = await controls.count();
  const reached = new Set<string>();
  await page.locator("body").focus();
  for (let i = 0; i < count + 40; i++) {
    await page.keyboard.press("Tab");
    reached.add(await page.evaluate(() => document.activeElement?.getAttribute("data-k") ?? ""));
  }
  return Array.from({ length: count }, (_, i) => reached.has(String(i)));
}
