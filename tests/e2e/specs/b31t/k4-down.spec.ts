import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { downPort } from "../b20t/down";
import { start503 } from "../b31/answer503";
import { recordsOfKey } from "../b31/db";
import { confirmFails } from "../b31/fails";
import { locales, newAmount, texts } from "../b31/texts";
import { test } from "../consoleErrors";
import { startGate } from "../donate/b21t/gate";

// B-31 K4 when the API fails. Run with B20_API_DOWN_PORT (API_URL of the web app) and --workers=1.
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");

for (const locale of locales) {
  test(`B-31 K4 /${locale}: an API error shows an error and no confirmation; after a reload, one record`, async ({ page }) => {
    const t = texts[locale];
    await page.goto(`/${locale}/sponsors/review?campaigns=lucky-rescue&amount=${newAmount()}`);
    const key = await confirmFails(page, locale);
    await expect(page.getByRole("heading", { name: t.confirmationTitle })).toHaveCount(0);
    expect(recordsOfKey(key)).toEqual([]);
    await proof(page, locale === "en" ? "k4-down" : "k4-down-ms");
    const stop503 = await start503();
    expect(await confirmFails(page, locale)).toBe(key);
    await stop503();
    expect(recordsOfKey(key)).toEqual([]);

    const gate = await startGate();
    try {
      gate.state.drop = true;
      expect(await confirmFails(page, locale)).toBe(key);
      const first = recordsOfKey(key);
      expect(first).toHaveLength(1);
      await page.reload();
      expect(new URL(page.url()).searchParams.get("key")).toBe(key);
      gate.state.drop = false;
      await page.getByRole("button", { name: t.confirm }).click();
      await expect(page).toHaveURL(new RegExp(`/sponsors/confirmation\\?ref=${first[0].reference}$`));
      await expect(page.getByRole("heading", { name: t.confirmationTitle })).toBeVisible();
      expect(recordsOfKey(key)).toEqual(first);
    } finally {
      await gate.stop();
    }
  });
}
