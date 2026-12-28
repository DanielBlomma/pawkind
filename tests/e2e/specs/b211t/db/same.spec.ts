import { expect } from "@playwright/test";

import { cards } from "../../sponsorDashboardSteps";
import { milo, namesOn, views } from "../names";
import { openDashboard, openMapCard } from "../steps";
import { test } from "../test";

// B-211: the visible text of the dashboard card and of the map list is the same as before the change.
const lines = {
  en: { part: "Your simulated amount", progress: "Public progress of the campaign", raised: "RM 0 raised of RM 300 (0%)", map: "RM 0 raised of RM 300" },
  ms: { part: "Jumlah simulasi anda", progress: "Kemajuan awam kempen", raised: "RM 0 terkumpul daripada RM 300 (0%)", map: "RM 0 dikumpul daripada RM 300" },
};
for (const { locale, width } of views) {
  test(`/${locale} at ${width}: the visible text of the card and of the map list`, async ({ page, member, malay }) => {
    const { other } = namesOn(locale, member, malay);
    const { part, progress, raised, map } = lines[locale];
    await page.setViewportSize({ width, height: 900 });
    await openDashboard(page, locale, [other, milo[locale]]);
    const card = (await cards(page)).filter((texts) => texts.includes(other));
    expect(card).toEqual([["Demo", other, member.shelter, part, "RM 100", progress, raised]]);
    await openMapCard(page, locale, member.shelter);
    const entry = page.locator("#map .map-entry").filter({ hasText: other });
    const shown = (await entry.innerText()).replace(/\u00a0/g, " ").split("\n").filter(Boolean);
    expect(shown).toEqual([other, "0%", map]);
  });
}
