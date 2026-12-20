import { expect, type Page } from "@playwright/test";
import { join, resolve } from "node:path";

// The snapshot of Daniel's artifact (docs/design/artifact/README.md).
const dir = resolve(import.meta.dirname, "../../../../docs/design/artifact");
const origin = "http://artifact.local";
const masks = "[data-pk-mask]";

/** Opens the saved artifact Discover, with no network. */
export async function openReference(page: Page) {
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({ path: join(dir, new URL(route.request().url()).pathname) }),
  );
  await page.goto(`${origin}/discover.html`);
}

/** At most 2 % different pixels against the reference picture; any colour change counts (threshold 0). */
export async function matchesReference(page: Page, width: number) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`discover-${width}.png`, {
    fullPage: true,
    animations: "disabled",
    caret: "hide",
    mask: [page.locator(masks)],
    threshold: 0,
    maxDiffPixelRatio: 0.02,
  });
}
