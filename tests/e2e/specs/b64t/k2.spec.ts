import { test } from "../consoleErrors";
import { locales } from "../b19/login";
import { checkPage, picture, widths } from "../b19t/steps";
import { axeInEachTheme } from "../b62/axe";
import { approvedShelter, saveInApi } from "../b22/steps";
import { openPreview } from "./flow";
import { expectIntro } from "./intro";

/** B-64 K2: an approved shelter keeps the old preview intro (since B-22, its draft is in the API). */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the campaign preview intro of an approved shelter`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await approvedShelter(page, locale);
    await saveInApi(page, locale);
    await openPreview(page, locale);
    await expectIntro(page, locale, false);
    await checkPage(page);
    await axeInEachTheme(page);
    await page.getByRole("banner").getByRole("combobox").selectOption({ index: 0 });
    await picture(page, locale === "en" ? `k2-${width}` : `k2-ms-${width}`);
  });
}
