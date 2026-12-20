import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pages } from "../pages";
import { openReference } from "./reference";
import { shellLook } from "./shellLook";

// B-92 T2: the header and the footer of each page are the artifact port. The text sizes, the fonts, the colours, the
// header height and the Donate pill are the same as in the artifact snapshot (docs/design/artifact).
test.use({ document404: true });

for (const width of [1280, 390]) {
  test(`at ${width} CSS px, each page in en has the header and the footer of the artifact`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    await openReference(page);
    await page.evaluate(() => document.fonts.ready);
    const artifact = await page.evaluate(shellLook);
    expect(artifact.donate).toMatch(/^89x39 /);
    for (const path of pages) {
      await page.goto(`/en${path}`);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(shellLook), `/en${path}`).toEqual(artifact);
    }
  });
}
