import { type Box, number, pathPoints } from "./path";

/** The box of a shape with its stroke. */
export function shapeBox(element: Element): Box {
  // The stroke can come from the shape or from a group. The default stroke-width of SVG is 1.
  const color = element.closest("[stroke]")?.getAttribute("stroke");
  const strokeWidth = Number(element.closest("[stroke-width]")?.getAttribute("stroke-width") ?? 1);
  const stroke = color && color !== "none" ? strokeWidth / 2 : 0;
  const grow = (box: Box) => ({
    left: box.left - stroke,
    top: box.top - stroke,
    right: box.right + stroke,
    bottom: box.bottom + stroke,
  });
  switch (element.tagName) {
    case "rect": {
      const [x, y] = [number(element, "x"), number(element, "y")];
      return grow({ left: x, top: y, right: x + number(element, "width"), bottom: y + number(element, "height") });
    }
    case "circle":
    case "ellipse": {
      const [cx, cy] = [number(element, "cx"), number(element, "cy")];
      const rx = number(element, element.tagName === "circle" ? "r" : "rx");
      const ry = number(element, element.tagName === "circle" ? "r" : "ry");
      return grow({ left: cx - rx, top: cy - ry, right: cx + rx, bottom: cy + ry });
    }
    case "path": {
      const points = pathPoints(element.getAttribute("d") ?? "");
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      return grow({ left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) });
    }
    default:
      throw new Error(`The test cannot measure the element <${element.tagName}>`);
  }
}
