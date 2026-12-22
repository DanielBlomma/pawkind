import type { Page } from "@playwright/test";

import type { PaintHelpers } from "./paintHelpers";
import type { ShapeBehind } from "./shapeBehind";
import type { ShapePaint } from "./shapePaint";

/** Each paint of an svg shape with the colour behind it: window.pkShapes(shape) gives [paint, behind][]. */
export type ShapePairs = (shape: SVGGeometryElement) => Promise<[string, string][]>;

/** Puts pkShapes into the page, after pkPaints, pkBehind and pkPainted. */
export function installShapePairs(page: Page) {
  return page.evaluate(() => {
    const helpers = window as unknown as { pkPaints: PaintHelpers; pkBehind: ShapeBehind; pkPainted: ShapePaint };
    // The fill and the stroke colour, when the browser paints a pixel of them.
    const pairs: ShapePairs = async (shape) => {
      const found: [string, string][] = [];
      for (const part of ["fill", "stroke"] as const) {
        const colour = helpers.pkPaints[part](shape);
        if (colour && (await helpers.pkPainted(shape, part))) found.push([colour, helpers.pkBehind(shape)]);
      }
      return found;
    };
    Object.assign(window, { pkShapes: pairs });
  });
}
