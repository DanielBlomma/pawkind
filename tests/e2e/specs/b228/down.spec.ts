import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { downPort, startApiAgain } from "../b20t/down";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";

// B-228: Cloud Run stops the API after a pause, and the first visit starts it again. The run is down.config.ts.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

/** Longer than the old limit of 5 seconds. */
const startMs = 7000;

test("the first visit waits for the start of the API and shows the campaigns and the shelters", async ({ page }) => {
  const t = messages("en");
  const server = await startApiAgain(startMs);
  try {
    const begin = Date.now();
    await page.goto("/en");
    const waited = Date.now() - begin;
    await expect(page.getByText(t.Browse.loadError)).toHaveCount(0);
    await expect(page.getByText(t.DiscoverMap.error)).toHaveCount(0);

    const shelters = page.locator('#map [data-pk-mask="map-count"]');
    await shelters.scrollIntoViewIfNeeded();
    await expect(shelters).toHaveText("Four shelters.");
    await expectSeen(shelters);
    await expect(page.locator("#map .map-dot")).toHaveCount(4);

    const cards = page.locator(".browse-list > li");
    await expect(cards).toHaveCount(4);
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      await expectSeen(card);
    }
    await expect(page.locator(".browse-count")).toHaveText("8 campaigns found");
    expect(waited, "the visit waited for the start").toBeGreaterThanOrEqual(startMs);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
