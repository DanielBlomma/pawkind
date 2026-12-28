import { locales } from "../b19/login";
import { downPort } from "../b20t/down";
import { expectReview } from "./parts";
import { test } from "./test";

// B-195: the API is stopped, and the choice has only a demo campaign. The run is down.config.ts.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
const milo = { en: "Vaccines for Milo – Paws Haven KL", ms: "Vaksin untuk Milo – Paws Haven KL" };
for (const locale of locales) {
  test(`/${locale}: the review of a demo campaign opens with the API stopped`, async ({ page }) => {
    await page.goto(`/${locale}/sponsors/review?campaigns=milo-vaccines&amount=500`);
    await expectReview(page, locale, [[milo[locale], "RM 500"]], "RM 500", ["milo-vaccines"]);
  });
}
