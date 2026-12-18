import { expect } from "@playwright/test";

import { published } from "../b14";
import { expectNoAxeIssueInEachTheme as axe } from "../b8/axeInEachTheme";
import { downPort, startApiAgain } from "../b20t/down";
import { test } from "../consoleErrors";
import { locales, settingModes } from "../pages";
import { texts } from "../b14t";

// B-52: with the API down, the shelter dashboard shows the error of Discover and no amount. Try again shows the
// donations when the API answers again.
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");
test.describe.configure({ mode: "serial" });

for (const locale of locales) {
  const t = texts[locale];

  test(`B-52 /${locale}: the dashboard shows the error, and Try again shows the donations again`, async ({ page }) => {
    await page.goto(`/${locale}/shelters/demo`);
    const main = page.getByRole("main");
    await expect(main.locator(".browse-count[role=status]")).toHaveText(t.Shelter.donationsError);
    await expect(main.getByRole("table")).toHaveCount(0);
    expect(await main.innerText()).not.toMatch(/RM\s*\d/);
    const retry = main.getByRole("link", { name: t.Browse.tryAgain });
    const box = (await retry.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);

    const server = await startApiAgain();
    try {
      await retry.click();
      await expect(main.getByRole("table", { name: t.Shelter.donationsTitle })).toHaveCount(published.length);
      await expect(main.getByRole("status")).toHaveCount(0);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });

  test(`B-52 /${locale}: the dashboard error has no serious axe issue`, async ({ page }) => {
    for (const { storage } of settingModes) await axe(page, `/${locale}/shelters/demo`, storage);
    await expect(page.getByRole("main").getByRole("status")).toHaveText(t.Shelter.donationsError);
  });
}
