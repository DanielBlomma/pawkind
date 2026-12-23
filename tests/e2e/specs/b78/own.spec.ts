import { expect, type Page } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { locales, logIn } from "../b19/login";
import { approvedShelter, saveInApi } from "../b22/steps";
import { campaign } from "../b32/donor";
import { test } from "../consoleErrors";
import { expectLookOf, reference } from "./creamCheck";

/** The open page has the Discover cream look (B-78 T5) and no horizontal scroll. */
async function expectCream(page: Page, discover: Awaited<ReturnType<typeof reference>>) {
  await expectLookOf(page, discover, "primary");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
}

// The pages of a logged-in shelter (?dashboard=own) have the cream look.
for (const width of [1280, 390, 320]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const locale of locales) {
      test(`${locale}: the dashboard, new campaign and draft of a new approved shelter`, async ({ page }) => {
        test.setTimeout(90_000);
        const discover = await reference(page);
        await approvedShelter(page, locale);
        const id = await saveInApi(page, locale);
        await expectCream(page, discover);
        await page.goto(`/${locale}/shelters`);
        await expectCream(page, discover);
        await page.goto(`/${locale}/shelters/new?dashboard=own`);
        await expectCream(page, discover);
        await page.goto(`/${locale}/shelters/drafts/${id}?dashboard=own`);
        await expectCream(page, discover);
      });

      test(`${locale}: the dashboard and the update page of a seed shelter member`, async ({ page }) => {
        const discover = await reference(page);
        await logIn(page, makeMember("selangor-stray-care"), locale);
        await expectCream(page, discover);
        await page.goto(`/${locale}/campaigns/${campaign}/update?dashboard=own`);
        await expectCream(page, discover);
      });
    }
  });
}
