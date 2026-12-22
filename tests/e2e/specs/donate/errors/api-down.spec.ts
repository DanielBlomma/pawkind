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
    confirm: "I have paid (simulated)",
    error: "We cannot reach the demo server now. No money moved. Try again, or go back to the amount.",
  },
  ms: {
    confirm: "Saya sudah bayar (simulasi)",
    error: "Kami tidak dapat menghubungi pelayan demo sekarang. Tiada wang berpindah. Cuba lagi, atau kembali ke jumlah.",
  },
};

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} when the API does not answer, a short error shows, and Try again gives one receipt`, async ({ page }) => {
    const t = cases[locale];
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    await page.getByRole("button", { name: t.confirm }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.error);
    const key = await reviewKey(page);
    expect(recordsOfKey(key)).toEqual([]);

    const server = await startApiAgain();
    try {
      await page.getByRole("button", { name: t.confirm }).click();
      const reference = await receiptRef(page);
      expect(recordsOfKey(key).map((record) => record.reference)).toEqual([reference]);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
}
