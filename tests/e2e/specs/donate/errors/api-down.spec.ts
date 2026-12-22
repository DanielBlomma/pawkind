import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { receiptRef, reviewKey } from "../steps";
import { startApiAgain } from "./apiAgain";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT (b20t/api-down.spec.ts).
test.skip(!downPort, "Only for the API down run.");

const cases = {
  en: {
    pay: { duitnow_qr: ["DuitNow QR", "I have paid (simulated)"], card: ["Simulated card", "Confirm simulated donation"] },
    error: "We cannot reach the demo server now. No money moved. Try again, or go back to the amount.",
  },
  ms: {
    pay: { duitnow_qr: ["DuitNow QR", "Saya sudah bayar (simulasi)"], card: ["Kad simulasi", "Sahkan derma simulasi"] },
    error: "Kami tidak dapat menghubungi pelayan demo sekarang. Tiada wang berpindah. Cuba lagi, atau kembali ke jumlah.",
  },
};

for (const [locale, method] of [["en", "duitnow_qr"], ["ms", "card"], ["en", "card"], ["ms", "duitnow_qr"]] as const) {
  test(`/${locale} ${method}: when the API does not answer, an error shows, and Try again gives one receipt`, async ({ page }) => {
    const t = cases[locale];
    const [radio, button] = t.pay[method];
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    await page.getByRole("radio", { name: radio }).check();
    await page.getByRole("button", { name: button }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.error);
    const key = await reviewKey(page);
    expect(recordsOfKey(key)).toEqual([]);

    const server = await startApiAgain();
    try {
      await page.getByRole("button", { name: button }).click();
      const reference = await receiptRef(page);
      expect(recordsOfKey(key)).toEqual([expect.objectContaining({ reference, method })]);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
}
