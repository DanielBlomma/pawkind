import { expect, type Page } from "@playwright/test";

import { locales, type Loc } from "../../b19/login";
import { snap } from "../../b26/db/tester/shots";
import { historyLines, logInModerator } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { days, seed } from "../seed";

// B-84 criteria 1 and 2: the browser (and the run, TZ) is in New York, not in Malaysia.
test.use({ timezoneId: "America/New_York" });

/** The dates of the audit history page, oldest first (the page shows the newest first). */
async function dates(page: Page, path: string) {
  await page.goto(path);
  return (await historyLines(page)).map((line) => line[0]).reverse();
}

const expectDays = (shown: string[], locale: Loc, what: string) => {
  expect.soft(shown, what).toHaveLength(3);
  days[locale].forEach((day, i) => expect.soft(shown[i], `${what} ${i}`).toBe(day));
};

for (const locale of locales) {
  test(`${locale}: the audit history of a campaign and of a shelter shows the Malaysia day`, async ({ page }) => {
    const { email } = await logInModerator(page, locale);
    const data = seed(email);
    try {
      expectDays(await dates(page, `/${locale}/moderation/shelters/${data.shelters[0].slug}`), locale, "shelter");
      await snap(page, `k1-shelter-history-${locale}`);
      expectDays(await dates(page, `/${locale}/moderation/campaigns/${data.slug}`), locale, "campaign");
      await snap(page, `k1-campaign-history-${locale}`);
    } finally {
      data.drop();
    }
  });
}
