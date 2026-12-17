import { expect, test } from "@playwright/test";

import { dashboardCampaigns as demo } from "../../../apps/web/lib/shelterDashboard";
import { locales, noConsoleErrors, texts } from "./b12t";
import { fillSteps, luna, saveDraft } from "./b12t-flow";
import { proof } from "./b12t-proof";

// B-12 K1: each status is text, and the demo shelter and the demo campaigns show "Demo" (#2127).
for (const locale of locales) {
  test(`${locale}: K1 each campaign has its status as text, also a new Draft`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const s = texts[locale].Shelter;
    const main = page.getByRole("main");
    await fillSteps(page, locale);
    await saveDraft(page, locale);
    await expect(main.getByText(s.demoLabel, { exact: true }).first()).toBeVisible();

    const draft = texts[locale].NewCampaign.campaignName.replace("{animal}", luna.name);
    const all = [{ name: draft, status: "draft" as const }, ...demo.map((c) => ({ name: c.name[locale], status: c.status }))];
    const cards = main.locator("li");
    await expect(cards).toHaveCount(all.length);
    const looks = new Set<string>();
    for (const [index, item] of all.entries()) {
      const card = cards.nth(index);
      await expect(card.getByRole("heading", { level: 3 })).toHaveText(item.name);
      const label = card.getByText(s.status[item.status], { exact: true });
      await expect(label).toBeVisible();
      if (index > 0) await expect(card.getByText(s.demoLabel, { exact: true })).toBeVisible();
      looks.add(await label.evaluate((e) => ["color", "background-color", "border-color"].map((p) => getComputedStyle(e).getPropertyValue(p)).join()));
    }
    // The same colours for each status: only the text tells the status.
    expect(looks.size).toBe(1);
    await proof(page, locale === "en" ? "k1" : "k1-ms");

    done();
  });
}
