import { expect } from "@playwright/test";

import { contrastRatio } from "../../../../packages/design-system/src/index";
import { locales } from "../b75/shelter";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { selectTheme, themeNames, widths } from "../theme/themeSteps";
import { expectBar } from "./expectBar";

// The track of the default theme is rgba(245, 239, 227, 0.12) of the design on the card, as Chromium draws it.
const colours = {
  default: { card: "#0F3326", track: "#2B493D", fill: "#E3A93B" },
  "high-contrast": { card: "#FFFFFF", track: "#E0E0E0", fill: "#000000" },
};
const cases = locales.flatMap((locale) => themeNames.flatMap((theme) => widths.map((width) => ({ locale, theme, width }))));

for (const { locale, theme, width } of cases) {
  test(`/${locale} ${theme} at ${width}: only the raised part of each shelter campaign bar has the fill colour`, async ({ page }) => {
    const { card, track, fill } = colours[theme];
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/shelter/paws-haven-kl`);
    await selectTheme(page, theme);
    const percents: number[] = [];
    for (const item of await page.locator("#campaigns .browse-card").all()) percents.push(await expectBar(item, colours[theme]));
    // One empty bar and one bar with a part in the fill colour.
    expect(percents).toContain(0);
    expect(percents.some((percent) => percent > 5 && percent < 95)).toBe(true);
    expect(contrastRatio(fill, track)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(fill, card)).toBeGreaterThanOrEqual(3);
    if (locale !== "en") return;
    await proof(page, `${theme === "default" ? "k1" : "k3"}-${width}`, page.locator("#campaigns .browse-list"));
    if (theme === "default") await proof(page, `k2-${width}`, page.locator("#campaigns .card-progress").nth(percents.indexOf(0)));
  });
}
