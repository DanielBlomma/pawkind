import { expect, type Page } from "@playwright/test";

import { bothSizes } from "../box";
import { make } from "../make";

/** The campaign has no image in the two sizes, because it is not published. */
export async function expectNoImage(page: Page, id: string) {
  for (const size of bothSizes) expect((await make(page, id, size, "ms")).result).toBe("not-found");
}
