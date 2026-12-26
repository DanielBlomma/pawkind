import { locales } from "../b19/login";
import { test } from "../consoleErrors";
import { allSteps, expectNotFound } from "./notFound";

// B-194: an unknown id and an id with a bad encoding give the 404 page of the page language on each step.
const ids = ["no-such-campaign", "%ZZ", "%E0%A4%A", "milo%2Fvaccines", "milo-vaccines%20", "MILO-VACCINES"];
test.use({ document404: true });
for (const locale of locales) {
  for (const id of ids) {
    test(`/${locale}: each step of the campaign id ${id} gives 404`, async ({ page }) => {
      await expectNotFound(page, locale, id, allSteps);
    });
  }
}
