import { expect } from "@playwright/test";

import { holdScripts } from "../../b15t-slow";
import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { holdAnswer, reviewKey } from "../steps";
import { referenceOf, storedReceipts } from "./helpers";

// The keyboard user waits until Confirm is enabled: before the page scripts load, Confirm is disabled.
const review = "/en/campaigns/milo-vaccines/donate/review?amount=20";
const confirm = "I have paid (simulated)";

for (const scripts of ["normal", "slow"]) {
  test(`Enter two times on Confirm makes one receipt and one record (${scripts} page scripts)`, async ({ page }) => {
    const button = page.getByRole("button", { name: confirm });
    const releaseScripts = scripts === "slow" ? await holdScripts(page) : null;
    await page.goto(review, { waitUntil: releaseScripts ? "commit" : "load" });
    if (releaseScripts) {
      await expect(button).toBeDisabled();
      releaseScripts();
    }
    const { release, requests } = await holdAnswer(page);
    await expect(button).toBeEnabled();
    await button.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    const key = await reviewKey(page);
    release();
    const reference = await referenceOf(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your donation");
    expect(await storedReceipts(page)).toHaveLength(1);
    expect(requests).toHaveLength(1);
    expect(recordsOfKey(key).map((r) => r.reference)).toEqual([reference]);
  });
}
