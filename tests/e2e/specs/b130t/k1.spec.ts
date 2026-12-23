import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, setLarger, shot, size } from "./title";

// K1 (B-130): at 1280 CSS px the Discover list title grows when the user turns on Larger text on the settings page.
// It stays large after a reload, and goes back to the standard size when the user turns Larger text off again.
test.use({ viewport: { width: 1280, height: 800 } });

const standard = { root: "16px", font: "56.32px" };
const large = { root: "20px", font: "70.4px" };

for (const locale of locales) {
  test(`K1 /${locale} at 1280 CSS px: the title grows with Larger text, after a reload too, and goes back`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    const before = await size(page, locale);
    expect(before).toMatchObject(standard);

    await setLarger(page, locale, true);
    const on = await size(page, locale);
    expect(on).toMatchObject(large);
    expect(on.height).toBeGreaterThan(before.height);
    // The K3 picture at 1280 CSS px (ms, Larger text on) gives context; the K3 tests prove the narrow widths.
    await shot(page, locale, locale === "en" ? "k1-1280" : "k3-1280");

    await page.reload();
    expect(await size(page, locale)).toMatchObject(large);

    await setLarger(page, locale, false);
    expect(await size(page, locale)).toMatchObject(standard);
    await page.reload();
    expect(await size(page, locale)).toMatchObject(standard);
  });
}
