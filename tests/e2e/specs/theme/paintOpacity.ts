import type { Locator } from "@playwright/test";

/** The opacity of the part as the browser paints it: fill or stroke opacity × the opacity of each ancestor. */
export function paintOpacity(shape: Locator, part: "fill" | "stroke") {
  return shape.evaluate((element: Element, key) => {
    let opacity = parseFloat(getComputedStyle(element).getPropertyValue(`${key}-opacity`));
    for (let up: Element | null = element; up; up = up.parentElement) opacity *= parseFloat(getComputedStyle(up).opacity);
    return opacity;
  }, part);
}
