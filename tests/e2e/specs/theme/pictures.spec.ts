import { test } from "../consoleErrors";
import { openDonateForm } from "./donateForm";
import { showSpecimens } from "./specimens";
import { selectTheme, themeNames, widths } from "./themeSteps";

for (const theme of themeNames) {
  test(`K2 K6: pictures of the error, disabled and status states in theme ${theme}`, async ({ page }) => {
    test.skip(!process.env.BEVIS_DIR, "Pictures only for the proof (BEVIS_DIR)");
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await openDonateForm(page);
      await selectTheme(page, theme);
      await showSpecimens(page);
      await page.locator("main form button[type=submit]").click();
      await page.locator("#specimens").screenshot({ path: `${process.env.BEVIS_DIR}/k2-${theme}-${width}.png` });
      await page.locator("main").screenshot({ path: `${process.env.BEVIS_DIR}/k6-${theme}-${width}.png` });
    }
  });
}
