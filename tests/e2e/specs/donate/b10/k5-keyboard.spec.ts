import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { proof, tabTo } from "./amount";
import { confirmButton, receiptReference, rm, row, storedReceipts, text } from "./helpers";
import { keyboardToReview } from "./journey";
import { recordMouse } from "./mouse";

// K5: the full donor journey from browse to receipt with the keyboard only, against the API.
for (const [locale, width] of [["en", 1280], ["en", 390], ["ms", 390]] as const) {
  test(`/${locale} at ${width}: Discover, campaign, amount, review, Confirm, receipt and back to Discover with only the keyboard`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await recordMouse(page);
    const t = text[locale];
    await keyboardToReview(page, locale);

    await tabTo(page, confirmButton(page, locale));
    await page.keyboard.press("Enter");
    const reference = await receiptReference(page, locale);
    await expect(row(page, t.reference)).toHaveText(reference);
    await expect(row(page, t.amount)).toHaveText(rm("20"));
    await expect(row(page, t.campaign)).toHaveText(t.milo);
    await expect(row(page, t.payment)).toHaveText(t.simulated);

    const discover = page.getByRole("main").getByRole("link", { name: t.discover });
    await tabTo(page, discover);
    await discover.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await expect(discover).toBeFocused();
    await expect(discover).toBeInViewport();
    await proof(page, `k5-${locale === "en" ? width : `ms-${width}`}`, discover, "center");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${locale}`);

    expect(await page.evaluate(() => sessionStorage.getItem("b10-mouse"))).toBeNull();
    expect(await storedReceipts(page)).toHaveLength(1);
  });
}
