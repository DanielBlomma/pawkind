import { test } from "../consoleErrors";
import { shelter } from "./shelter";
import { sponsor } from "./sponsor";
import { input } from "./input";

/**
 * B-16 criterion 1: the P0 journeys from start to end, at 320 px and at desktop width, with keys only or touch only.
 * The donor journey records a donation, so it is in specs/donate/b16-donor.spec.ts (project "donations").
 */
const journeys = { shelter, sponsor };
const widths = { "320 px": 320, desktop: 1280 };

for (const [widthName, width] of Object.entries(widths)) {
  for (const useTouch of [false, true]) {
    test.describe(`${widthName}, ${useTouch ? "touch" : "keyboard"}`, () => {
      test.use({ viewport: { width, height: 800 }, hasTouch: useTouch });
      for (const [name, journey] of Object.entries(journeys)) {
        test(`the ${name} journey`, async ({ page }) => journey(page, input(page, useTouch)));
      }
    });
  }
}
