import { expect } from "@playwright/test";

import { kitOf } from "../b139t/kit";
import { shot } from "../b139t/shots";
import { locales } from "../b19/login";
import { test } from "../consoleErrors";
import { scrollWidth } from "../sponsorDashboardSteps";
import { bothSizes } from "./box";
import { openImages } from "./download";
import { expectDownload } from "./downloadNow";
import { serveModules } from "./modules";

const drawing = { en: "A demo drawing of a cat, not a photo of Milo", ms: "Lukisan demo seekor kucing, bukan foto Milo" };
const title = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

/** B-143 criterion 1, demo shelter: one push downloads each image, with the progress at the time of the push. */
for (const locale of locales) {
  for (const width of [1280, 390]) {
    test(`${locale} ${width}: the demo shelter downloads the two images`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 844 });
      await serveModules(page);
      let reads = 0;
      let raised = 100;
      await page.route("**/api/campaigns/milo-vaccines", async (route) => {
        reads += 1;
        const json = await (await route.fetch()).json();
        return route.fulfill({ json: { ...json, campaign: { ...json.campaign, raised } } });
      });
      await page.goto(`/${locale}/shelters/demo`);
      await page.waitForLoadState("networkidle");
      expect(reads, "no image before the kit opens").toBe(0);
      const kit = kitOf(page, "card-milo-vaccines");
      await openImages(kit, locale, drawing[locale]);
      raised = 321;
      const now = { id: "milo-vaccines", animal: "Milo", title: title[locale], raised };
      for (const size of bothSizes) await expectDownload(page, kit, size, locale, now, info);
      await expect(page).toHaveURL(`/${locale}/shelters/demo`);
      expect(await scrollWidth(page)).toBeLessThanOrEqual(0);
      if (locale === "en" && width === 390) await shot(page, "k1", kit);
    });
  }
}
