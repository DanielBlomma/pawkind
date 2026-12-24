import { test } from "../../b66/restore";
import { locales } from "../../b19/login";
import { checkPage, picture, widths } from "../../b19t/steps";
import { axeInEachTheme } from "../../b62/axe";
import { approvedShelter, saveInApi } from "../../b22/steps";
import { openPreview } from "../flow";
import { expectSendIntro } from "../sendIntro";
import { setTheme, themes } from "../../themes";

/**
 * B-64 K2: an approved shelter (its draft is in the API, B-22) sees the send intro of B-66, not the waiting intro.
 * In donations: the fixture returns the approved shelter to review after the test.
 */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the campaign preview intro of an approved shelter`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await approvedShelter(page, locale);
    await saveInApi(page, locale);
    await openPreview(page, locale);
    await expectSendIntro(page, locale);
    await checkPage(page);
    await axeInEachTheme(page);
    await setTheme(page, themes[0]);
    await picture(page, locale === "en" ? `k2-${width}` : `k2-ms-${width}`);
  });
}
