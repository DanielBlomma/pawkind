import { expect } from "@playwright/test";

import { downPort, startApiAgain } from "../b20t/down";
import { test } from "../consoleErrors";
import { cases, shot, texts as dash } from "./dash";

const texts = {
  en: { error: "Sorry, we cannot show the donations now.", retry: "Try again", draft: "Status: Draft" },
  ms: { error: "Maaf, kami tidak dapat menunjukkan derma sekarang.", retry: "Cuba lagi", draft: "Status: Draf" },
};

// B-52 criteria 1 and 2, error case: API_URL of the web app is the closed port B20_API_DOWN_PORT. The dashboard shows
// the error and no amount, the other parts stay, and Try again shows the donations when the API answers again.
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");
test.describe.configure({ mode: "serial" });

for (const { locale, width } of cases) {
  test(`B-52 down /${locale} ${width}: the dashboard shows the error and no amount`, async ({ page }) => {
    const t = texts[locale];
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/shelters/demo`);
    const main = page.getByRole("main");
    await expect(main.getByRole("status")).toHaveText(t.error);
    await expect(main.getByRole("table")).toHaveCount(0);
    expect(await main.innerText()).not.toMatch(/RM\s*\d/);
    await expect(main.getByText(t.draft, { exact: true })).toHaveCount(1);
    await expect(main.locator("li h3")).toHaveCount(5);
    const retry = main.getByRole("link", { name: t.retry });
    const box = (await retry.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    await shot(page, "down", locale, width);

    const server = await startApiAgain();
    try {
      await retry.click();
      await expect(main.getByRole("table", { name: dash[locale].title })).toHaveCount(3);
      await expect(main.getByRole("status")).toHaveCount(0);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
}
