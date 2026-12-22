import { test } from "../consoleErrors";
import { locales } from "../pages";
import { shelter } from "./shelter";
import { sponsor } from "./sponsor";
import { input } from "./input";
import { picture } from "../b98t/picture";

/**
 * B-16 criterion 1: the P0 journeys from start to end, at 320 px, 390 px and desktop width, with keys only or touch only,
 * in en and ms (B-98 criterion 5). The donor journey records a donation, so it is in specs/donate/b16-donor.spec.ts
 * (project "donations").
 */
const journeys = { shelter, sponsor };
const widths = { "320 px": 320, "390 px": 390, desktop: 1280 };

for (const [widthName, width] of Object.entries(widths)) {
  for (const useTouch of [false, true]) {
    test.describe(`${widthName}, ${useTouch ? "touch" : "keyboard"}`, () => {
      test.use({ viewport: { width, height: 800 }, hasTouch: useTouch });
      for (const [name, journey] of Object.entries(journeys)) {
        for (const locale of locales) {
          test(`the ${name} journey in ${locale}`, async ({ page }) => {
            await journey(page, input(page, useTouch), locale);
            if (!useTouch && width > 320) await picture(page, `k5-${name}-${locale}-${width}`);
          });
        }
      }
    });
  }
}
