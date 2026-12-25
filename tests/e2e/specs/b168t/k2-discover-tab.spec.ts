import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { focusOf } from "../theme/focus";
import { save } from "./save";
import { check } from "./check";
import type { Tile } from "./tiles";
import { seeAll } from "./seeAll";
import { open, walk } from "./walk";

/**
 * B-168 K2: each Tab stop on Discover has a 2 CSS px outline at 3:1 on its real pixels, in each theme. The Tab order
 * ends at the body within the limit of focus.spec.ts and comes back to the start. Also "See all" links.
 */
test.use({ document404: true });

for (const width of [1280, 390]) {
  test(`K2 /en at ${width}: each Tab stop has a 2 px outline at 3:1 on its pixels`, async ({ page, context }) => {
    test.setTimeout(6e5);
    await page.setViewportSize({ width, height: 900 });
    const decoder = await context.newPage();
    const tiles: Tile[] = [];
    for (const theme of ["default", "high-contrast"]) {
      const limit = await open(page, theme);
      const names = await walk(page, decoder, limit + 5, tiles, theme);
      expect(names.length + 1, "the Tab stops and the body fit in the limit").toBeLessThanOrEqual(limit);
      await page.keyboard.press("Tab");
      expect(await check(page, decoder, tiles, theme), "after the body: the start").toBe('a "Skip to main content"');
      await page.keyboard.press("Tab");
      expect((await focusOf(page))?.name, "then the first Tab stop again").toBe(names[0]);
      expect(await seeAll(page, decoder, names, tiles, theme)).toBeGreaterThan(0);
    }
    await save(decoder, tiles, `k2-${width}.png`);
  });
}
