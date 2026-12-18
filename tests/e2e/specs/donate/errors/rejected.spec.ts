import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { openRejected } from "./rejected";

const cases = {
  en: {
    confirm: "Confirm simulated donation",
    error: "We could not record this donation. No money moved. Go back to the amount and try again.",
    back: "Back to the amount",
  },
  ms: {
    confirm: "Sahkan derma simulasi",
    error: "Kami tidak dapat merekodkan derma ini. Tiada wang berpindah. Kembali ke jumlah dan cuba lagi.",
    back: "Kembali ke jumlah",
  },
};

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} when the API rejects the donation, a short error shows, no record is added, and the donor can go back`, async ({ page }) => {
    const t = cases[locale];
    const key = await openRejected(page, locale, t.confirm);
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.error);
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate/review?amount=30&key=${key}`);
    await expect(page.getByRole("button", { name: t.confirm })).toBeEnabled();
    expect(recordsOfKey(key)).toEqual([expect.objectContaining({ amount: 20 })]);
    expect(await page.evaluate(() => sessionStorage.getItem("pawkind-receipts"))).toBeNull();

    await page.getByRole("main").getByRole("link", { name: t.back }).first().click();
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate?amount=30`);
  });
}
