import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { eachFilterChangesTheList, searchChangesTheList } from "./k2Steps";
import { expectList, search, select, status, widths } from "./steps";

// K2: the search and each filter change the list, and the live region gives the count.
for (const width of widths) {
  test(`K2 at ${width} CSS px the search and each filter change the list and the announced count`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en");
    const live = status(page);
    await expect(live).toHaveCount(1);
    await expect(live).toHaveText("8 campaigns found");
    // The live region is on the page before the change and stays the same element, so a screen reader reads each new count.
    const region = await live.elementHandle();
    const regionText = () => region!.evaluate((element) => (element.isConnected ? element.textContent : "removed"));

    await searchChangesTheList(page, regionText);
    await eachFilterChangesTheList(page, regionText);

    // Two filters together.
    await select(page, "en", "speciesLabel").selectOption("cat");
    await select(page, "en", "locationLabel").selectOption("penang");
    await expectList(page, "en", ["rimau-eye-treatment"]);
    await proof(page, `k2-${width}`, search(page, "en"));

    // The search and a filter together.
    await select(page, "en", "locationLabel").selectOption("");
    await search(page, "en").fill("vaccines");
    await expectList(page, "en", ["milo-vaccines"]);
    expect(await regionText()).toBe("1 campaign found");
  });
}
