import { expect } from "@playwright/test";

import { texts } from "../b19/login";
import { downPort } from "../b20t/down";
import { startGate } from "../donate/b21t/gate";
import { test } from "./sponsor";
import { expectParts, milo } from "./steps";

// API_URL of the web app is a closed port. The run is down.config.ts.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: the review and the confirmation with the API down, and Try again`, async ({ page, member, amount }) => {
    const t = texts[locale];
    const { id, title } = locale === "ms" ? member.translated : member.campaign;
    const demo = `${milo[locale]} – Paws Haven KL`;
    const parts = (heading: string, names: string[]) => expectParts(page, locale, heading, names, amount, id);
    const names = [demo, `${title} – ${member.shelter}`];
    await page.goto(`/${locale}/sponsors/review?campaigns=milo-vaccines&amount=${amount}`);
    await parts(t.Sponsors.reviewTitle, [demo]);

    const review = `/${locale}/sponsors/review?campaigns=milo-vaccines,${id}&amount=${amount}`;
    await page.goto(review);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.loadErrorTitle);
    await expect(page).toHaveTitle(`${t.Campaign.loadErrorTitle} – ${t.Metadata.title}`);

    const gate = await startGate();
    try {
      await page.getByRole("link", { name: t.Campaign.tryAgain }).click();
      await parts(t.Sponsors.reviewTitle, names);
      await expect(page).toHaveURL(review);
      await page.getByRole("button", { name: t.Sponsors.confirm }).click();
      await parts(t.Sponsors.confirmationTitle, names);
    } finally {
      await gate.stop();
    }
    const reference = new URL(page.url()).searchParams.get("ref")!;
    await page.reload();
    await parts(t.Sponsors.confirmationTitle, [demo, t.Sponsors.nameMissing]);
    await expect(page.getByRole("main")).toContainText(reference);
  });
}
