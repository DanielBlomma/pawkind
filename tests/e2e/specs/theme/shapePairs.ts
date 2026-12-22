import type { Page } from "@playwright/test";

import type { PaintHelpers } from "./paintHelpers";
import type { ShapeBehind } from "./shapeBehind";

/** Each paint of an svg shape with the colour behind it: window.pkShapes(shape) gives [paint, behind][]. */
export type ShapePairs = (shape: SVGGeometryElement) => [string, string][];

/** Puts pkShapes into the page, after installPaintHelpers and installShapeBehind. */
export function installShapePairs(page: Page) {
  return page.evaluate(() => {
    const { pkPaints, pkBehind } = window as unknown as { pkPaints: PaintHelpers; pkBehind: ShapeBehind };
    // Whether a point of a 9 × 9 grid in the box of the shape is in its fill. A line or a straight path has no area.
    const area = (shape: SVGGeometryElement) => {
      const box = shape.getBBox();
      if (!box.width || !box.height) return false;
      for (let x = 0.5; x < 9; x++) {
        for (let y = 0.5; y < 9; y++) if (shape.isPointInFill(new DOMPoint(box.x + (box.width * x) / 9, box.y + (box.height * y) / 9))) return true;
      }
      return false;
    };
    const pairs: ShapePairs = (shape) => {
      const fill = pkPaints.fill(shape) && area(shape) ? pkPaints.fill(shape) : "";
      const found: [string, string][] = [];
      for (const paint of [fill, pkPaints.stroke(shape)]) if (paint) found.push([paint, pkBehind(shape)]);
      return found;
    };
    Object.assign(window, { pkShapes: pairs });
  });
}
