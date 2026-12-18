import { expect } from "@playwright/test";

import { simRow, table } from "../../b52t/dash";
import { brokenWords } from "../../b52t/words";
import { test } from "../../consoleErrors";
import { apiCampaign } from "../b54t/api";
import { donate } from "../b54t/donate";
import { deleteTestDonations } from "../db";

// B-52 criterion 2 on a phone: after a donation of RM 10,000, each date, mark and amount of the donation tables is
// readable. The browser does not break a word or an amount over two lines, such as "Simulate-d" or "RM 10,21-7".
test.beforeEach(() => deleteTestDonations());

for (const locale of ["en", "ms"] as const) {
  for (const width of [390, 320]) {
    test(`B-52 k2 /${locale} ${width}: the donation tables break no word over two lines`, async ({ page, request }) => {
      await page.setViewportSize({ width, height: 900 });
      await donate(page, locale, await apiCampaign(request, "max-sterilisation"), "10000");
      await page.goto(`/${locale}/shelters/demo`);
      await expect(table(page, locale, "max-sterilisation").locator("tbody tr").first()).toHaveText(
        simRow(locale, 10_000).join(""),
      );
      expect(await brokenWords(page)).toEqual([]);
    });
  }
}
