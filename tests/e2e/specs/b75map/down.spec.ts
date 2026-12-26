import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { downPort, startApiAgain } from "../b20t/down";
import { expectSeen } from "../b190t/seen";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { setTheme, themes } from "../themes";

// B-75 when the API does not answer: the map chapter shows the error state of Discover, and its Try again loads the
// page again, so the map and the campaign list both come back.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: the map chapter shows the error, with no serious axe issue`, async ({ page }) => {
    const t = messages(locale);
    await page.goto(`/${locale}`);
    const map = page.locator("#map");
    const status = map.getByRole("status");
    await expect(status).toHaveText(t.DiscoverMap.error);
    await expectSeen(status);
    await expect(map.locator(".map-row, .map-dot, .map-entry-bar, [data-pk-mask]")).toHaveCount(0);
    const box = await map.getByRole("button", { name: t.Browse.tryAgain }).boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
    for (const theme of themes) {
      await setTheme(page, theme);
      expect.soft(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
    }
  });
}

test("Try again of the map shows the map and the campaign list when the API answers again", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("#map .map-error")).toBeVisible();
  await expect(page.locator(".browse-list > li")).toHaveCount(0);
  const server = await startApiAgain();
  try {
    await page.locator("#map").getByRole("button", { name: "Try again" }).click();
    await expect(page.locator("#map .map-dot")).toHaveCount(4);
    await expect(page.locator("#map .map-error")).toHaveCount(0);
    await expect(page.locator(".browse-list > li")).toHaveCount(4);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
