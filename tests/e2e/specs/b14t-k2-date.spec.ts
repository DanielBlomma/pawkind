import { expect, test } from "@playwright/test";

import { formatDate } from "../../../apps/web/lib/date";
import { locales, main, milo, publish, toPreview, updateWith } from "./b14t";

// B-14 K2: the date of an update is the local date of "Approve and publish", and a donor finds the update from Discover.
test.use({ timezoneId: "Asia/Kuala_Lumpur" });

for (const locale of locales) {
  test(`${locale}: a preview before midnight and a publish after midnight give the date of the publish`, async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-17T23:59:40+08:00") });
    const text = `After midnight (${locale})`;
    await toPreview(page, locale, text);
    await expect(updateWith(page, text).locator("time")).toHaveText(formatDate("2026-12-17", locale));
    await page.clock.fastForward("00:30");
    await publish(page, locale);
    await expect(updateWith(page, text).locator("time")).toHaveAttribute("datetime", "2026-12-18");
    await expect(updateWith(page, text).locator("time")).toHaveText(formatDate("2026-12-18", locale));
  });

  test(`${locale}: a donor opens Milo from Discover and sees the published update first`, async ({ page }) => {
    const text = `For donors (${locale})`;
    await toPreview(page, locale, text);
    await publish(page, locale);
    await page.goto(`/${locale}`);
    await main(page).getByRole("link", { name: milo.name[locale], exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${milo.id}`);
    await expect(page.locator("main .campaign-updates > li p").first()).toHaveText(text);
  });
}
