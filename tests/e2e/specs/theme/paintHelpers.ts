import type { Page } from "@playwright/test";

/** The helpers for the colours that the browser really paints (B-79). */
export type PaintHelpers = {
  borders: (style: CSSStyleDeclaration) => string[];
  fill: (shape: Element) => string;
  shapePaints: (shape: SVGGeometryElement) => string[];
};

/** Puts the helpers into the page as window.pkPaints. Call it again after each navigation. */
export function installPaintHelpers(page: Page) {
  return page.evaluate(() => {
    // Chromium gives a fully transparent colour as rgba(0, 0, 0, 0) or as color(srgb 1 0 0 / 0).
    const clear = (colour: string) => /(^rgba\(.*, 0|\/ 0)\)$/.test(colour);
    // A colour with opacity 0 or a stroke with width 0 paints nothing.
    const paints = (colour: string, opacity: string, width = "1") =>
      colour !== "none" && !clear(colour) && parseFloat(opacity) > 0 && parseFloat(width) > 0;
    // The fill that the shape paints, or "".
    const fill = (shape: Element) => {
      const style = getComputedStyle(shape);
      return paints(style.fill, style.fillOpacity) ? style.fill : "";
    };
    const helpers: PaintHelpers = {
      // The colour of each border side that the browser draws.
      borders: (style) => {
        const colours: string[] = [];
        for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
          const drawn = parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none";
          if (drawn && !clear(style[`border${side}Color`])) colours.push(style[`border${side}Color`]);
        }
        return colours;
      },
      fill,
      // The fill and the stroke that the shape paints.
      shapePaints: (shape) => {
        const style = getComputedStyle(shape);
        const stroke = paints(style.stroke, style.strokeOpacity, style.strokeWidth) ? style.stroke : "";
        return [fill(shape), stroke].filter(Boolean);
      },
    };
    Object.assign(window, { pkPaints: helpers });
  });
}
