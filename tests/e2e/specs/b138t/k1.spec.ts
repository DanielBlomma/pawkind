import { expect } from "@playwright/test";

import { toFacts, next, summary } from "../axeStates/newCampaignSteps";
import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "../axeStates/scan";
import { test } from "../consoleErrors";
import { messages } from "../locale/texts";
import { locales } from "../pages";
import { applyTheme, themes } from "../themes";

const bevis = new URL("../../../../.orkestern/bevis/", import.meta.url).pathname;

// B-138 T3 criterion 1: the pictures of one scanned state (the new campaign form, step 2 with errors) in each width,
// language and theme. k1-WIDTH.png is en in the default theme; k1-samples/ has the others.
for (const width of widths) {
  for (const locale of locales) {
    test(`k1 ${width} px /${locale}: the form errors of step 2 have no serious axe issue, with the pictures`, async ({ page }) => {
      const t = messages[locale];
      await setWidth(page, width);
      await page.goto(`/${locale}/shelters/new`);
      await page.waitForLoadState("networkidle");
      await toFacts(page, t);
      await next(page, t);
      await expect(summary(page, t)).toContainText(t.NewCampaign.errors.animalNameRequired);
      await expectNoSeriousIssueInEachTheme(page);
      for (const theme of themes) {
        await applyTheme(page, theme);
        await page.screenshot({ path: `${bevis}k1-samples/${locale}-${theme}-${width}.png`, fullPage: true });
        if (locale === "en" && theme === themes[0]) await page.screenshot({ path: `${bevis}k1-${width}.png`, fullPage: true });
      }
    });
  }
}
