import type { Locator } from "@playwright/test";

/** Sets an inline style of the shape and gives the old value and priority back. */
export function setStyle(shape: Locator, name: string, value: string, priority = "important") {
  return shape.evaluate((element: SVGElement, [key, next, level]) => {
    const old = [element.style.getPropertyValue(key), element.style.getPropertyPriority(key)] as const;
    element.style.setProperty(key, next, level);
    return old;
  }, [name, value, priority]);
}

/**
 * Hides the contents of the outermost svg of the shape: inline opacity 0 with priority important on each direct child.
 * The svg keeps its CSS background and shadow. It gives the old opacity and priority of each child back.
 */
export function hideSvgContents(shape: Locator) {
  return shape.evaluate((element: SVGGeometryElement) => {
    let outer = element.ownerSVGElement;
    while (outer?.ownerSVGElement) outer = outer.ownerSVGElement;
    return [...(outer?.children ?? [])].map((child) => {
      const { style } = child as SVGElement;
      const old = [style.getPropertyValue("opacity"), style.getPropertyPriority("opacity")];
      style.setProperty("opacity", "0", "important");
      return old;
    });
  });
}

/** Gives each direct child of the outermost svg of the shape its old opacity and priority (hideSvgContents) back. */
export function showSvgContents(shape: Locator, old: string[][]) {
  return shape.evaluate((element: SVGGeometryElement, values) => {
    let outer = element.ownerSVGElement;
    while (outer?.ownerSVGElement) outer = outer.ownerSVGElement;
    for (const [index, child] of [...(outer?.children ?? [])].entries()) {
      if (values[index]) (child as SVGElement).style.setProperty("opacity", values[index][0], values[index][1]);
    }
  }, old);
}
