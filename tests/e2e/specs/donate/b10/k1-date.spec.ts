import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirm20, row, text } from "./helpers";

// K1: the date is the date of the API record in the time zone of the donor, not in UTC.
const zone = "Pacific/Kiritimati"; // UTC+14
test.use({ timezoneId: zone });

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} the receipt date is the local date of the donor`, async ({ page }) => {
    await confirm20(page, locale);
    const now = new Date();
    const long = new Intl.DateTimeFormat(`${locale}-MY`, { dateStyle: "long", timeZone: zone }).format(now);
    const iso = new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(now);
    await expect(row(page, text[locale].date)).toHaveText(long);
    await expect(row(page, text[locale].date).locator("time")).toHaveAttribute("datetime", iso);
  });
}
