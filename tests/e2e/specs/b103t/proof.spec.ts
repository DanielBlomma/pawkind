import { expect } from "@playwright/test";

import { freshSettings } from "../b98t/headerState";
import { header, view } from "../b102t/proofParts";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { headerSizes } from "./headerSizes";

// The B-103 proof pictures (with BEVIS_DIR), with Larger text and Simplified view: k1 the new page after a click on
// the header link "For shelters", k2 its header with the full paw and PawKind, k4 the header targets with an outline.
for (const [locale, width] of [["ms", 390], ["en", 1280]] as const) {
  test(`B-103 proof pictures k1, k2 and k4 in ${locale} at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const { Nav, Settings } = messages(locale);
    await freshSettings(page, locale);
    for (const label of [Settings.largeTextLabel, Settings.simplifiedLabel]) {
      await page.getByRole("checkbox", { name: label }).check();
    }
    console.log(`${locale} ${width}: scrollY in Settings before the click ${await page.evaluate(() => scrollY)}`);
    await page.getByRole("banner").getByRole("link", { name: Nav.shelters, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await page.waitForTimeout(500);
    const paw = await page.locator(".shell-paw").boundingBox();
    console.log(`${locale} ${width}: scrollY ${await page.evaluate(() => scrollY)}, paw top ${paw?.y}`);
    await view(page, `k1-${width}`);
    await header(page, `k2-${width}`);
    console.log(`${locale} ${width}: header targets ${JSON.stringify(await page.evaluate(headerSizes))}`);
    await page.addStyleTag({ content: "header a { outline: 2px dashed #d0008f !important; outline-offset: -2px; }" });
    await header(page, `k4-${width}`);
  });
}
