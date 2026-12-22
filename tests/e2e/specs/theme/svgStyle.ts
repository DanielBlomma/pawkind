import type { Locator } from "@playwright/test";

/** Sets an inline style of the shape and gives the old value and priority back. */
export function setStyle(shape: Locator, name: string, value: string, priority = "important") {
  return shape.evaluate((element: SVGElement, [key, next, level]) => {
    const old = [element.style.getPropertyValue(key), element.style.getPropertyPriority(key)] as const;
    element.style.setProperty(key, next, level);
    return old;
  }, [name, value, priority]);
}

/** Hides or shows the contents of the outermost svg of the shape. The svg keeps its CSS background and shadow. */
export function hideSvgContents(shape: Locator, hidden: boolean) {
  return shape.evaluate((element: SVGGeometryElement, on) => {
    let outer = element.ownerSVGElement;
    while (outer?.ownerSVGElement) outer = outer.ownerSVGElement;
    outer?.toggleAttribute("data-pk-hidden", on);
    if (document.getElementById("pk-hidden")) return;
    document.head.append(Object.assign(document.createElement("style"), { id: "pk-hidden", textContent: "[data-pk-hidden] > * { opacity: 0 !important; }" }));
  }, hidden);
}
