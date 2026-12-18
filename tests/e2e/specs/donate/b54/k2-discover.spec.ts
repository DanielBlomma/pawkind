import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { apiAmounts, donate7, expected } from "./steps";
import { picture } from "./picture";
import { locales, texts } from "./texts";

// Criteria 2 and 3: after one donation, Discover shows the API amount, and the old Demo box with its button is gone.
for (const locale of locales) {
  test(`B-54 /${locale}: Discover shows the recorded amount and no old Demo box`, async ({ page, request }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const before = await apiAmounts(request);
    await donate7(page, locale);
    const after = await apiAmounts(request);
    expect(after.raised).toBe(Math.round((before.raised + 7) * 100) / 100);

    await page.goto(`/${locale}`);
    const card = main.locator(".browse-card").filter({ hasText: t.bella });
    await expect(card.locator(".campaign-progress-text")).toHaveText(expected(locale, after).progress);
    await expect(main.getByRole("heading", { name: t.oldBox })).toHaveCount(0);
    await expect(main.getByRole("button", { name: t.oldButton })).toHaveCount(0);
    await expect(main.locator("form")).toHaveCount(0);
    await picture(page, `k2-discover-${locale}`);
  });
}
