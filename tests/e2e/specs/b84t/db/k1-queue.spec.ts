import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { snap } from "../../b26/db/tester/shots";
import { logInModerator, queueItem } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { days, seed } from "../seed";

// B-84 criteria 1 and 2: the browser (and the run, TZ) is in New York, not in Malaysia.
test.use({ timezoneId: "America/New_York" });

for (const locale of locales) {
  test(`${locale}: the evidence, the reports and the sign-ups in the queue show the Malaysia day`, async ({ page }) => {
    const { email } = await logInModerator(page, locale);
    const data = seed(email);
    try {
      await page.reload();
      const item = queueItem(page, data.name(locale));
      const evidence = await item.locator("ul.moderation-evidence > li").allTextContents();
      const reports = await item.locator(".moderation-report-reason").allTextContents();
      expect.soft(evidence).toHaveLength(3);
      expect.soft(reports).toHaveLength(3);
      for (const [i, day] of days[locale].entries()) {
        expect.soft(evidence[i], `evidence ${i}`).toContain(` ${day}: b84-${i}.pdf`);
        expect.soft(reports[i], `report ${i}`).toMatch(new RegExp(`, ${day}$`));
        const signedUp = queueItem(page, data.shelters[i].name).locator("dl.moderation-facts dd").nth(1);
        await expect.soft(signedUp, `sign-up ${i}`).toHaveText(day);
      }
      await item.scrollIntoViewIfNeeded();
      await snap(page, `k1-queue-${locale}`);
    } finally {
      data.drop();
    }
  });
}
