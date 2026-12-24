import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { editControls } from "./edit";
import { texts } from "./shelter";

// The unknown shelter is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

test("a visitor with ?edit=1, or ?edit=demo on a shelter that is not the demo, sees no edit controls", async ({ page }) => {
  for (const path of ["/en/shelter/paws-haven-kl?edit=1", "/en/shelter/island-animal-rescue?edit=demo"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
    await expect(editControls(page).any).toHaveCount(0);
    await expect(page.getByText(texts.en.ShelterEdit.viewAsVisitor)).toHaveCount(0);
  }
});

test("an unknown shelter gives the 404 page of the app", async ({ page }) => {
  for (const path of ["/en/shelter/no-such-shelter", "/ms/shelter/no-such-shelter"]) {
    const answer = await page.goto(path);
    expect(answer?.status()).toBe(404);
    const locale = path.startsWith("/ms") ? "ms" : "en";
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[locale].NotFound.title);
  }
});
