import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { allIds, chip, expectList, status, widths } from "./steps";

// K2 (B-59): each type-of-help chip changes the list, and the live region gives the count with the type of help
// (B-96). "All" is the reset.
const byCause = [
  ["medical", ["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"], "3 campaigns found for Medical care"],
  ["food", ["coco-food", "putih-food"], "2 campaigns found for Food and care"],
  ["sterilisation", ["oyen-sterilisation", "max-sterilisation"], "2 campaigns found for Sterilisation"],
  ["rescue", ["lucky-rescue"], "1 campaign found for Rescue"],
] as const;

for (const width of widths) {
  test(`K2 at ${width} CSS px each chip changes the list and the announced count`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en");
    const live = status(page);
    await expect(live).toHaveCount(1);
    await expect(live).toHaveText("8 campaigns found");
    await expect(chip(page, "en", "")).toHaveAttribute("aria-pressed", "true");
    // The live region stays the same element, so a screen reader reads each new count.
    const region = await live.elementHandle();
    const regionText = () => region!.evaluate((element) => (element.isConnected ? element.textContent : "removed"));

    for (const [cause, ids, count] of byCause) {
      await chip(page, "en", cause).click();
      await expectList(page, "en", [...ids]);
      expect(await regionText()).toBe(count);
      await expect(chip(page, "en", cause)).toHaveAttribute("aria-pressed", "true");
      await expect(chip(page, "en", cause)).toContainText("✓");
      await expect(chip(page, "en", "")).toHaveAttribute("aria-pressed", "false");
    }
    await proof(page, `k2-${width}`, chip(page, "en", "rescue"));

    await chip(page, "en", "").click();
    await expectList(page, "en", allIds);
    expect(await regionText()).toBe("8 campaigns found");
  });
}
