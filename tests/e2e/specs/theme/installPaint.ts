import type { Page } from "@playwright/test";

import { installInk } from "./ink";
import { installHelpers } from "./pageHelpers";
import { installPaintHelpers } from "./paintHelpers";
import { installShapeBehind } from "./shapeBehind";
import { installShapePaint } from "./shapePaint";
import { installShapePairs } from "./shapePairs";

/** Puts all helpers of renderedPairs into the page, in the sequence of their needs. Call it after each navigation. */
export async function installPaint(page: Page) {
  for (const install of [installHelpers, installPaintHelpers, installShapeBehind, installInk, installShapePaint, installShapePairs]) {
    await install(page);
  }
}
