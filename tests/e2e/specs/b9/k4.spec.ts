import { expect } from "@playwright/test";

import { expectNoAccountOrCard, recurring } from "./account";
import { amountStep, locales, review, rm, text } from "./data";
import { test } from "./fixture";
import { field } from "./steps";

// K4: the flow asks for no account and no card data, and no recurring option is selected.
for (const locale of locales) {
  const t = text[locale];
  test(`K4 /${locale} the donor goes from the amount to the receipt with no account, no card field and no recurring option`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await expectNoAccountOrCard(page);
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await page.getByRole("radio", { name: t.other }).check();
    // The only fields of the amount step: the three preset amounts, Another amount and the amount field.
    const fields = page.getByRole("main").locator("input, select, textarea");
    await expect(fields).toHaveCount(5);
    const labels = await page.getByRole("main").getByRole("radio").evaluateAll((all) => all.map((radio) => radio.closest("label")?.textContent));
    expect(labels).toEqual([rm("20"), rm("50"), rm("100"), t.other]);
    await expect(page.getByRole("main")).not.toContainText(recurring);
    await expectNoAccountOrCard(page);
    await field(page, locale).fill("25");
    await page.getByRole("button", { name: t.continue }).click();

    await expect(page).toHaveURL(review(locale, "?amount=25"));
    // B-120: the only fields are the two method radios.
    await expect(fields).toHaveCount(2);
    await expect(fields.and(page.getByRole("radio"))).toHaveCount(2);
    await expect(page.getByRole("main")).not.toContainText(recurring);
    await expectNoAccountOrCard(page);
    await page.getByRole("button", { name: t.confirm }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.receipt);
    await expect(fields).toHaveCount(0);
    await expectNoAccountOrCard(page);
  });
}
