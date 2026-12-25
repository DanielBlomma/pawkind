import { expect, test } from "@playwright/test";

import { localDate } from "../../../apps/web/lib/receipts";
import { campaigns } from "../../../apps/web/lib/campaigns";
import { locales, milo, proof, publish, toPreview, today, updateWith, type Loc } from "./b14t";

// B-14 K2: the campaign page shows the updates, newest first, in each tab (#3517).
const items = "main .campaign-updates > li";
const fixture = (l: Loc) => campaigns.find((c) => c.id === milo.id)!.updates.map((u) => u.text[l]);

for (const locale of locales) {
  test(`${locale}: two updates show newest first with the date, also after a reload`, async ({ page, context }) => {
    const [first, second] = [`First (${locale})\nLine two`, `Second (${locale})`];
    await toPreview(page, locale, first, true);
    await publish(page, locale);
    await toPreview(page, locale, second);
    await publish(page, locale);
    for (const round of ["published", "reload"]) {
      await expect(page.locator(`${items} p`), round).toHaveText([second, first, ...fixture(locale)]);
      for (const n of [0, 1]) {
        await expect(page.locator(`${items} time`).nth(n)).toHaveText(today(locale));
        await expect(page.locator(`${items} time`).nth(n)).toHaveAttribute("datetime", localDate(new Date()));
      }
      await expect(page.locator(items).nth(0).locator("img")).toHaveCount(0);
      await expect(page.locator(items).nth(1).getByRole("img")).toBeVisible();
      expect(await page.locator(`${items} p`).nth(1).innerText()).toContain("\nLine two");
      await page.reload();
    }
    await proof(page, locale === "en" ? "k2" : "k2-ms");
    await page.goto(`/${locale}/campaigns/max-sterilisation`);
    await expect(page.locator(items).first()).toBeVisible();
    await expect(updateWith(page, second)).toHaveCount(0);
    const other = await context.newPage();
    await other.goto(`/${locale}/campaigns/${milo.id}`);
    await expect(other.locator(`${items} p`)).toHaveText([second, first, ...fixture(locale)]);
  });
}
