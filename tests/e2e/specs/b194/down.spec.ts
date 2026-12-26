import { expect } from "@playwright/test";

import { texts } from "../b19/login";
import { downPort } from "../b20t/down";
import { startGate } from "../donate/b21t/gate";
import { row } from "../donate/journey/steps";
import { test } from "./member";
import { stepPaths } from "./stepPaths";

// The API does not answer: API_URL of the web app is a closed port. The run is down.config.ts.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const locale of ["en", "ms"] as const) {
  const t = texts[locale];
  const demo = [t.Donate.title, t.Donate.reviewTitle, t.Donate.receiptNotFoundTitle, t.Sponsor.title];

  for (const [i, step] of stepPaths.entries()) {
    test(`/${locale}${step} with the API down: a demo campaign stays, a member campaign shows the load error`, async ({ page, member }) => {
      const heading = page.getByRole("heading", { level: 1 });
      expect((await page.goto(`/${locale}/campaigns/milo-vaccines${step}`))?.status()).toBe(200);
      await expect(heading).toHaveText(demo[i].replace("{animal}", "Milo"));
      await page.goto(`/${locale}/campaigns/${member.campaign.id}${step}`);
      await expect(heading).toHaveText(t.Campaign.loadErrorTitle);
      await expect(page).toHaveTitle(`${t.Campaign.loadErrorTitle} – ${t.Metadata.title}`);
    });
  }

  test(`/${locale}: Try again opens the same review when the API answers again`, async ({ page, member }) => {
    const review = `/${locale}/campaigns/${member.campaign.id}/donate/review?amount=20&method=card`;
    await page.goto(review);
    const gate = await startGate();
    try {
      await page.getByRole("link", { name: t.Campaign.tryAgain }).click();
      await expect(row(page, t.Donate.reviewCampaign)).toHaveText(member.campaign.title);
      await expect(page).toHaveURL(review);
      await expect(page.getByRole("radio", { name: t.Donate.methodCard })).toBeChecked();
    } finally {
      await gate.stop();
    }
  });
}
