import type { Page } from "@playwright/test";

import type { PageHelpers } from "./pageHelpers";
import type { PaintHelpers } from "./paintHelpers";

/** Each paint of an svg shape with the colour behind it: window.pkShapes(shape) gives [paint, behind][]. */
export type ShapePairs = (shape: SVGGeometryElement) => [string, string][];

/**
 * Puts pkShapes into the page, after installHelpers and installPaintHelpers. The colour behind a shape is the fill of
 * the last earlier shape of the svg that covers the four corners of the shape, else the background of the svg.
 * A ring does not cover a mark in its hole. A straight line can have a height of 0.
 */
export function installShapePairs(page: Page) {
  return page.evaluate(() => {
    const helpers = window as unknown as { pkHelpers: PageHelpers; pkPaints: PaintHelpers };
    const { fill, shapePaints } = helpers.pkPaints;
    // Whether the fill of the shape covers each client point.
    const covers = (shape: SVGGeometryElement, points: DOMPoint[]) => {
      const inverse = shape.getScreenCTM()?.inverse();
      for (const point of points) if (!inverse || !shape.isPointInFill(point.matrixTransform(inverse))) return false;
      return true;
    };
    const pairs: ShapePairs = (shape) => {
      const { left, right, top, bottom, width, height } = shape.getBoundingClientRect();
      const corners = [new DOMPoint(left, top), new DOMPoint(right, top), new DOMPoint(left, bottom), new DOMPoint(right, bottom)];
      let behind = helpers.pkHelpers.background(shape.ownerSVGElement);
      for (const other of shape.ownerSVGElement?.querySelectorAll("*") ?? []) {
        if (other === shape) break;
        if (other instanceof SVGGeometryElement && fill(other) && covers(other, corners)) behind = fill(other);
      }
      const found: [string, string][] = [];
      if (width || height) for (const paint of shapePaints(shape)) found.push([paint, behind]);
      return found;
    };
    Object.assign(window, { pkShapes: pairs });
  });
}
