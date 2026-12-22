import type { Page } from "@playwright/test";

/** The helpers for the colours that the browser really paints (B-79). */
export type PaintHelpers = {
  borders: (style: CSSStyleDeclaration) => string[];
  fill: (shape: Element) => string;
  stroke: (shape: Element) => string;
};

/** Puts the helpers into the page as window.pkPaints. */
export function installPaintHelpers(page: Page) {
  return page.evaluate(() => {
    // Chromium gives a fully transparent colour as rgba(0, 0, 0, 0) or as color(srgb 1 0 0 / 0).
    const clear = (colour: string) => /(^rgba\(.*, 0|\/ 0)\)$/.test(colour);
    // A hidden shape, an opacity of 0 or a stroke width of 0 paints nothing.
    const paints = (shape: Element, colour: string, opacity: string, width = "1") =>
      shape.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      colour !== "none" && !clear(colour) && parseFloat(opacity) > 0 && parseFloat(width) > 0;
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
      // The fill colour of a shape, or "" when it paints no fill.
      fill: (shape) => {
        const style = getComputedStyle(shape);
        return paints(shape, style.fill, style.fillOpacity) ? style.fill : "";
      },
      // The stroke colour of a shape, or "" when it paints no stroke.
      stroke: (shape) => {
        const style = getComputedStyle(shape);
        return paints(shape, style.stroke, style.strokeOpacity, style.strokeWidth) ? style.stroke : "";
      },
    };
    Object.assign(window, { pkPaints: helpers });
  });
}
