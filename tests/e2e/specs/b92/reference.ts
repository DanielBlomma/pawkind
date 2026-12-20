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

/** The name and the HTML of each API data field, in page order. */
export function maskedFields(page: Page) {
  return page.locator(masks).evaluateAll((list) => list.map((e) => [e.getAttribute("data-pk-mask"), e.innerHTML]));
}

/** Puts the reference HTML into the fields with the same name and position, so that only the design differs. */
export async function copyFields(page: Page, fields: (string | null)[][]) {
  await page.locator(masks).evaluateAll((list, ref) => {
    const left = [...ref];
    for (const e of list) {
      const i = left.findIndex(([name]) => name === e.getAttribute("data-pk-mask"));
      if (i >= 0) e.innerHTML = left.splice(i, 1)[0][1] ?? "";
    }
  }, fields);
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
