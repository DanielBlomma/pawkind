import type { Page } from "@playwright/test";

const key = "pawkind-sponsorships";

/** Adds a simulated sponsorship of RM 100 to the storage of the tab, as the confirmation step does. Open a page first. */
export async function storeSponsorship(page: Page, campaignId = "lucky-rescue", reference = "SIM-B54T-0001") {
  const value = { reference, amount: 100, parts: [{ campaignId, amount: 100 }], date: "2026-12-18" };
  await page.evaluate(
    ([key, reference, value]) => {
      const stored = JSON.parse(sessionStorage.getItem(key) ?? "{}");
      sessionStorage.setItem(key, JSON.stringify({ ...stored, [reference]: JSON.parse(value) }));
    },
    [key, reference, JSON.stringify(value)],
  );
}

/** The amounts of the sponsorships in the storage of the tab. */
export const storedAmounts = (page: Page) =>
  page.evaluate((key) => Object.values(JSON.parse(sessionStorage.getItem(key) ?? "{}")).map((s) => (s as { amount: number }).amount), key);
