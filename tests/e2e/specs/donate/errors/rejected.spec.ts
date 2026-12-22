import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { openRejected } from "./rejected";

const cases = {
  en: {
    pay: { duitnow_qr: { radio: "DuitNow QR", button: "I have paid (simulated)" }, card: { radio: "Simulated card", button: "Confirm simulated donation" } },
    error: "We could not record this donation. No money moved. Go back to the amount and try again.",
    back: "Back to the amount",
  },
  ms: {
    pay: { duitnow_qr: { radio: "DuitNow QR", button: "Saya sudah bayar (simulasi)" }, card: { radio: "Kad simulasi", button: "Sahkan derma simulasi" } },
    error: "Kami tidak dapat merekodkan derma ini. Tiada wang berpindah. Kembali ke jumlah dan cuba lagi.",
    back: "Kembali ke jumlah",
  },
};

for (const [locale, method] of [["en", "card"], ["ms", "duitnow_qr"], ["en", "duitnow_qr"], ["ms", "card"]] as const) {
  test(`/${locale} ${method}: when the API rejects the donation, an error shows, no record is added, and Back works`, async ({ page }) => {
    const t = cases[locale];
    const search = await openRejected(page, locale, t.pay[method]);
    const key = new URLSearchParams(search).get("key")!;
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.error);
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate/review?amount=30&method=${method}&key=${key}`);
    await expect(page.getByRole("button", { name: t.pay[method].button })).toBeEnabled();
    expect(recordsOfKey(key)).toEqual([expect.objectContaining({ amount: 20, method })]);
    expect(await page.evaluate(() => sessionStorage.getItem("pawkind-receipts"))).toBeNull();

    await page.getByRole("main").getByRole("link", { name: t.back }).first().click();
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate?amount=30`);
  });
}
