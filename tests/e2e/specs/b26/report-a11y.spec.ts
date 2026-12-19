import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { pageLayout } from "../b15t-k5-layout";
import { axeInEachTheme } from "../b62/axe";
import { test } from "../consoleErrors";
import { openReport } from "./report";

// The parts of the Report action that a user pushes: the summary, the radio rows, the note and Send report.
const controls = ".campaign-report :is(summary, .pk-choice, textarea, button)";

/** B-26: the open Report action, also with the error of no reason, passes axe in each theme and fits 320 CSS px. */
for (const locale of locales) {
  test(`${locale}: the Report action passes axe and fits 320 CSS px`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    const form = await openReport(page, locale);
    await axeInEachTheme(page);
    await form.send.click();
    await expect(form.box.getByRole("alert")).toHaveText(texts[locale].Report.reasonMissing);
    await axeInEachTheme(page);
    await page.setViewportSize({ width: 320, height: 800 });
    const layout = await page.evaluate(pageLayout, controls);
    expect(layout).toEqual({ scroll: 0, outside: [], small: [], broken: [] });
    await expect(page.locator(controls)).toHaveCount(7);
  });
}
