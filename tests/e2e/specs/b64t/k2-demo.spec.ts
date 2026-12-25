import { test } from "../consoleErrors";
import { locales } from "../b19/login";
import { picture, widths } from "../b19t/steps";
import { axeInEachTheme } from "../b62/axe";
import { draftPreview } from "./flow";
import { expectIntro } from "./intro";
import { setTheme, themes } from "../themes";

/** B-64 K2 and B-181: the demo shelter sees the send intro and its button. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the preview intro of the demo shelter`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/shelters/demo`);
    await draftPreview(page, locale);
    await expectIntro(page, locale, false);
    await axeInEachTheme(page);
    await setTheme(page, themes[0]);
    await picture(page, locale === "en" ? `k2-demo-${width}` : `k2-demo-ms-${width}`);
  });
}
