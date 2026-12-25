import type { Page } from "@playwright/test";
import { join, resolve } from "node:path";

import { decidedOrder } from "./order";

// The snapshot of Daniel's artifact (docs/design/artifact/README.md).
const dir = resolve(import.meta.dirname, "../../../../docs/design/artifact");
const origin = "http://artifact.local";

/** Opens the saved artifact Discover, with no network, in the section order of B-182. */
export async function openReference(page: Page) {
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({ path: join(dir, new URL(route.request().url()).pathname) }),
  );
  await page.goto(`${origin}/discover.html`);
  await decidedOrder(page);
}
