import type { Locator } from "@playwright/test";

/**
 * Scrolls the shape to the centre and gives the clip of its paint in the viewport (B-79): the box of the shape plus
 * the stroke width × the miter limit × the scale. The viewport when the stroke bounds are not certain.
 */
export function paintClip(shape: Locator) {
  return shape.evaluate((element: SVGGeometryElement) => {
    element.scrollIntoView({ block: "center", inline: "center" });
    const { clientWidth, clientHeight } = document.documentElement;
    const style = getComputedStyle(element);
    const { a, b, c, d } = element.getScreenCTM() ?? { a: 1, b: 0, c: 0, d: 1 };
    const scale = Math.max(Math.hypot(a, b), Math.hypot(c, d));
    const certain = !style.strokeWidth.endsWith("%") && style.vectorEffect === "none";
    const pad = certain ? parseFloat(style.strokeWidth) * Math.max(parseFloat(style.strokeMiterlimit), 1) * scale + 2 : Infinity;
    const box = element.getBoundingClientRect();
    const x = Math.max(0, Math.floor(box.left - pad));
    const y = Math.max(0, Math.floor(box.top - pad));
    return { x, y, width: Math.min(clientWidth, Math.ceil(box.right + pad)) - x, height: Math.min(clientHeight, Math.ceil(box.bottom + pad)) - y };
  });
}
