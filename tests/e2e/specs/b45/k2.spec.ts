import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { seriousAxeIssues } from "../axeSteps";
import { takePictures } from "../proofSteps";
import { changeLanguage } from "./steps";

test.use({ document404: true });

// Paths with one dot, more than one dot, and a dot in a deeper segment.
const dotRests = ["a.b", "a.b.c", "x/a.b"];

for (const rest of dotRests) {
  test(`K2 on /en/${rest}, Bahasa Melayu opens /ms/${rest} with Malay text and lang ms`, async ({ page }) => {
    await page.goto(`/en/${rest}`);
    await page.waitForLoadState("networkidle");
    await changeLanguage(page, "ms", rest);
    expect(await seriousAxeIssues(page)).toEqual([]);
    if (rest === "a.b") await takePictures(page, "k2");
  });
}

test("K2 /en/abc without a dot: Bahasa Melayu still opens /ms/abc in ms", async ({ page }) => {
  await page.goto("/en/abc");
  await changeLanguage(page, "ms", "abc");
});
