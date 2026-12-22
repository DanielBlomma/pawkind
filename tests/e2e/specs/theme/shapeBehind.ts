import type { Page } from "@playwright/test";

import type { PageHelpers } from "./pageHelpers";
import type { PaintHelpers } from "./paintHelpers";

/** The colour behind an svg shape. */
export type ShapeBehind = (shape: SVGGeometryElement) => string;

/** pkBehind: the fill of the last earlier circle or rect that covers the shape, else the svg background. */
export function installShapeBehind(page: Page) {
  return page.evaluate(() => {
    const { pkHelpers, pkPaints } = window as unknown as { pkHelpers: PageHelpers; pkPaints: PaintHelpers };
    // Whether a whole (opaque, no clip or mask up to the svg) circle or rect covers each client point.
    const covers = (shape: Element, points: DOMPoint[]) => {
      const round = shape instanceof SVGCircleElement || shape instanceof SVGRectElement;
      let whole = pkPaints.fill(shape).startsWith("rgb(") && getComputedStyle(shape).fillOpacity === "1";
      for (let up: Element | null = shape; up instanceof SVGElement; up = up.parentElement) {
        const { clipPath, mask, opacity } = getComputedStyle(up);
        whole &&= clipPath === "none" && mask === "none" && opacity === "1";
      }
      const inverse = whole && round && shape.getScreenCTM()?.inverse();
      if (!inverse) return false;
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
