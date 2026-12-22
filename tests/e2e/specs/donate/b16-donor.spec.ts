import { test } from "../consoleErrors";
import { donor } from "../b16/donor";
import { input } from "../b16/input";
import { locales } from "../pages";
import { picture } from "../b98t/picture";

/** B-16 criterion 1 and B-98 criterion 5, the donor journey. It records a donation, so it runs in "donations". */
const widths = { "320 px": 320, "390 px": 390, desktop: 1280 };

for (const [widthName, width] of Object.entries(widths)) {
  for (const useTouch of [false, true]) {
    test.describe(`${widthName}, ${useTouch ? "touch" : "keyboard"}`, () => {
      test.use({ viewport: { width, height: 800 }, hasTouch: useTouch });
      for (const locale of locales) {
        test(`the donor journey in ${locale}`, async ({ page }) => {
          await donor(page, input(page, useTouch), locale);
          if (!useTouch && width > 320) await picture(page, `k5-donor-${locale}-${width}`);
        });
      }
    });
  }
}
