import type { Page } from "@playwright/test";

import type { Ink } from "./ink";

/** Whether the browser paints a pixel of the fill or the stroke of an svg shape: window.pkPainted(shape, part). */
export type ShapePaint = (shape: SVGGeometryElement, part: "fill" | "stroke") => Promise<boolean>;

// The geometry and the stroke properties that the copy of the shape keeps.
const kept = "fill-rule stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset";
const geometry = "vector-effect d cx cy r rx ry x y width height";

/** Puts pkPainted into the page. It draws a copy of the shape alone, with only the part in black, with pkInk. */
export function installShapePaint(page: Page) {
  return page.evaluate((names) => {
    const { pkInk } = window as unknown as { pkInk: Ink };
    const painted: ShapePaint = async (shape, part) => {
      const { width, height } = shape.ownerSVGElement?.getBoundingClientRect() ?? { width: 0, height: 0 };
      const matrix = shape.getCTM();
      if (!width || !height || !matrix) return false;
      const copy = shape.cloneNode() as SVGGeometryElement;
      const style = getComputedStyle(shape);
      for (const name of names) copy.style.setProperty(name, style.getPropertyValue(name));
      Object.assign(copy.style, { transform: "none", opacity: "1", fillOpacity: "1", strokeOpacity: "1" });
      Object.assign(copy.style, { fill: part === "fill" ? "#000" : "none", stroke: part === "stroke" ? "#000" : "none" });
      const { a, b, c, d, e, f } = matrix;
      const shapes = `<g transform="matrix(${[a, b, c, d, e, f]})">${new XMLSerializer().serializeToString(copy)}</g>`;
      return pkInk(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shapes}</svg>`, width, height);
    };
    Object.assign(window, { pkPainted: painted });
  }, `${kept} ${geometry}`.split(" "));
}
