import { expect, type Locator } from "@playwright/test";

import { formatMoney } from "../../../../apps/web/lib/money";
import { fill, texts, type Loc } from "../b75/shelter";
import type { Card } from "./api";

/** The Now showing card has each public campaign of the shelter: the title, the percent, the bar and the amounts. */
export async function expectEntries(card: Locator, locale: Loc, campaigns: Card[]) {
  const t = texts[locale].DiscoverMap;
  const entries = card.locator(".map-entry");
  await expect(entries).toHaveCount(campaigns.length);
  for (const [i, c] of campaigns.entries()) {
    const entry = entries.nth(i);
    const ratio = c.raised / c.target;
    const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(ratio);
    await expect(entry.locator(".map-entry-title")).toHaveText(c.name[locale]);
    await expect(entry.locator(".map-entry-percent")).toHaveText(percent);
    const money = { raised: formatMoney(c.raised, locale), target: formatMoney(c.target, locale) };
    await expect(entry.locator(".map-entry-amount")).toHaveText(fill(t.amount, money));
    const [drawn, track] = await entry.locator(".map-entry-bar").evaluate((el) => [
      el.firstElementChild?.getBoundingClientRect().width ?? -1,
      el.getBoundingClientRect().width,
    ]);
    await expect(entry.locator(".map-entry-bar")).toBeVisible();
    expect(track, `the drawn track of ${c.id}`).toBeGreaterThan(0);
    if (c.raised > 0) await expect(entry.locator(".map-entry-bar > div")).toBeVisible();
    expect(Math.abs(drawn - Math.min(ratio, 1) * track), `the drawn bar of ${c.id}`).toBeLessThanOrEqual(1);
  }
}
