import { expect, type Page } from "@playwright/test";

import { logInModerator } from "../../b26/moderator";
import { locales } from "../../b19/login";
import { seed } from "../../b84t/seed";
import { noSeriousAxeIssue } from "../../b78t/axe";
import { test } from "../../consoleErrors";
import { setTheme, themes } from "../../themes";
import { expectLookOf, reference } from "../creamCheck";

/** The hydrated queue items (#2413), or the 3 B-84 rows of the history card. */
async function expectContent(page: Page, path: string) {
  if (path.endsWith("/moderation")) await expect(page.locator(".moderation-item .pk-button--primary").first()).toBeEnabled();
  else await expect(page.locator("ol.pk-card.moderation-history > li")).toHaveCount(3);
}

const scroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// B-78 T6: the moderator pages with the B-84 records: the cream look at 1280 and 390, axe in each theme, 320 CSS px.
for (const locale of locales) {
  test(`${locale}: the queue, the two histories and the provenance page of the moderator`, async ({ page }) => {
    test.setTimeout(120_000);
    const discover = await reference(page);
    const { email } = await logInModerator(page, locale);
    const data = seed(email);
    const paths = ["/moderation", `/moderation/shelters/${data.shelters[0].slug}`, `/moderation/campaigns/${data.slug}`, `/provenance/${data.slug}`];
    try {
      for (const path of paths) {
        await page.goto(`/${locale}${path}`);
        await expectContent(page, path);
        for (const width of [1280, 390]) {
          await page.setViewportSize({ width, height: 900 });
          await expectLookOf(page, discover);
        }
        await noSeriousAxeIssue(page);
        await setTheme(page, themes[0]);
        await page.setViewportSize({ width: 320, height: 900 });
        expect(await scroll(page), path).toBe(0);
      }
    } finally {
      data.drop();
    }
  });
}
