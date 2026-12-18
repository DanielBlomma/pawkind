import { expect } from "@playwright/test";

import { downPort } from "../b20t/down";
import { test } from "../consoleErrors";
import { startGate } from "../donate/b21t/gate";
import { start503 } from "./answer503";
import { recordsOfKey } from "./db";
import { confirmFails } from "./fails";
import { locales, texts, uuid } from "./texts";

// The API down run: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");

for (const locale of locales) {
  test(`B-31 /${locale}: no answer, 503 and a lost answer show an error; Confirm again gives one record`, async ({ page }) => {
    await page.goto(`/${locale}/sponsors/review?campaigns=lucky-rescue&amount=300`);
    const key = await confirmFails(page, locale);
    expect(recordsOfKey(key)).toEqual([]);

    const stop503 = await start503();
    expect(await confirmFails(page, locale)).toBe(key);
    await stop503();
    expect(recordsOfKey(key)).toEqual([]);

    const gate = await startGate();
    try {
      gate.state.drop = true;
      expect(await confirmFails(page, locale)).toBe(key);
      expect(recordsOfKey(key)).toHaveLength(1);
      gate.state.drop = false;
      await page.getByRole("button", { name: texts[locale].confirm }).click();
      await expect(page).toHaveURL(new RegExp(`/sponsors/confirmation\\?ref=${uuid}$`));
      const reference = new URL(page.url()).searchParams.get("ref");
      expect(recordsOfKey(key).map((record) => record.reference)).toEqual([reference]);
    } finally {
      await gate.stop();
    }
  });
}
