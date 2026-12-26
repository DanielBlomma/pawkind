import { expect } from "@playwright/test";

import { mapParts } from "../b75map/map";
import { views } from "../b190t/shelter";
import { test } from "../consoleErrors";
import { selectTheme } from "../theme/themeSteps";
import { barOf, openDiscover, selectShelter } from "./card";
import { colours } from "./colours";
import { ends } from "./ends";

// B-200 edge case: the theme changes two times while the card is open. The page does not load again.
for (const { locale, width } of views) {
  test(`/${locale} at ${width}: a change of the theme changes the bars of the open card at once`, async ({ page, request }) => {
    await openDiscover(page, { locale, width, theme: "default" });
    const milo = (await selectShelter(page, request, "paws-haven-kl")).find(({ id }) => id === "milo-vaccines")!;
    const { map, card } = mapParts(page);
    const open = await map.locator(".map-card").elementHandle();
    for (const theme of ["default", "high-contrast", "default"] as const) {
      await selectTheme(page, theme);
      const running = await map.locator(".map-entry").evaluateAll((all) => all.flatMap((entry) => entry.getAnimations({ subtree: true })).length);
      expect(running, "no slow change of the colours").toBe(0);
      const { track, fill } = colours[theme];
      expect(ends(await barOf(page, locale, milo)), theme).toEqual({ start: fill, end: track });
      await expect(card).toHaveText("Paws Haven KL");
      expect(await open!.evaluate((element) => element.isConnected), "the same open card").toBe(true);
    }
  });
}
