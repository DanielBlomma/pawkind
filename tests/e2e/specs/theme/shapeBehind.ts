import type { Page } from "@playwright/test";

import type { PageHelpers } from "./pageHelpers";
import type { PaintHelpers } from "./paintHelpers";

/** The colour behind an svg shape: window.pkBehind(shape). */
export type ShapeBehind = (shape: SVGGeometryElement) => string;

/**
 * Puts pkBehind into the page, after pkHelpers and pkPaints. It gives the fill of the last earlier circle or rect that
 * covers the four corners of the shape (convex, so all of the box), else the background of the svg.
 */
export function installShapeBehind(page: Page) {
  return page.evaluate(() => {
    const { pkHelpers, pkPaints } = window as unknown as { pkHelpers: PageHelpers; pkPaints: PaintHelpers };
    // Whether an opaque, unclipped circle or rect covers each client point.
    const covers = (shape: Element, points: DOMPoint[]) => {
      const style = getComputedStyle(shape);
      const round = shape instanceof SVGCircleElement || shape instanceof SVGRectElement;
      const opaque = pkPaints.fill(shape).startsWith("rgb(") && style.fillOpacity === "1" && style.opacity === "1";
      const inverse = round && shape.getScreenCTM()?.inverse();
      if (!opaque || style.clipPath !== "none" || style.mask !== "none" || !inverse) return false;
      for (const point of points) if (!shape.isPointInFill(point.matrixTransform(inverse))) return false;
      return true;
    };
    const behind: ShapeBehind = (shape) => {
      const { left, right, top, bottom } = shape.getBoundingClientRect();
      const corners = [new DOMPoint(left, top), new DOMPoint(right, top), new DOMPoint(left, bottom), new DOMPoint(right, bottom)];
      let colour = pkHelpers.background(shape.ownerSVGElement);
      for (const other of shape.ownerSVGElement?.querySelectorAll("*") ?? []) {
        if (other === shape) break;
        if (covers(other, corners)) colour = pkPaints.fill(other);
      }
      return colour;
    };
    Object.assign(window, { pkBehind: behind });
  });
}
