import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { snap } from "../../b26/db/tester/shots";
import { historyLines, logInModerator } from "../../b26/moderator";
import { provenancePath } from "../../b32/provenance";
import { test } from "../../consoleErrors";
import { clocks, days, seed } from "../seed";

// B-84 criterion 3: the browser (and the run, TZ) is in New York, not in Malaysia.
test.use({ timezoneId: "America/New_York" });

for (const locale of locales) {
  test(`${locale}: each event has the same day on the audit history and the AI and approval history`, async ({ page }) => {
    const { email } = await logInModerator(page, locale);
    const data = seed(email);
    try {
      await page.goto(`/${locale}/moderation/campaigns/${data.slug}`);
      const audit = (await historyLines(page)).map((line) => line[0]).reverse();
      await snap(page, `k3-history-${locale}`);
      await page.goto(provenancePath(locale, data.slug));
      const items = page.getByRole("main").locator("ol.provenance-list > li");
      const when = await Promise.all((await items.all()).map((item) => item.locator("dd").first().textContent()));
      await snap(page, `k3-provenance-${locale}`);
      expect.soft(audit).toHaveLength(3);
      expect.soft(when).toHaveLength(3);
      for (const [i, day] of days[locale].entries()) {
        expect.soft(audit[i], `audit ${i}`).toBe(day);
        expect.soft(when[i], `provenance ${i}`).toContain(`${day}, ${clocks[i]} (`);
        expect.soft(when[i]?.split(", ")[0], `same day ${i}`).toBe(audit[i]);
      }
    } finally {
      data.drop();
    }
  });
}
