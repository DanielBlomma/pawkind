import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

const folder = join(__dirname, "../public/demo");
const drawings = readdirSync(folder).filter((name) => name.endsWith(".svg"));

type Box = { left: number; top: number; right: number; bottom: number };

const number = (element: Element, name: string) => Number(element.getAttribute(name) ?? 0);

/** The points of a path with only absolute M, L, Q and Z commands. A quadratic curve stays inside the hull of its points. */
function pathPoints(data: string): [number, number][] {
  expect(data, `path "${data}" has only the commands M, L, Q and Z`).toMatch(/^[MLQZ\d\s.,-]*$/);
  const values = (data.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  expect(values.length % 2, `path "${data}" has pairs of coordinates`).toBe(0);
  return values.flatMap((value, index) => (index % 2 === 0 ? [[value, values[index + 1]] as [number, number]] : []));
}

/** The box of a shape with its stroke. */
function shapeBox(element: Element): Box {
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

test("the demo folder has only the cat and the dog drawings", () => {
  expect(drawings.sort()).toEqual(["cat.svg", "dog.svg"]);
});

test.each(drawings)("each shape of %s with its stroke stays fully inside the viewBox", (name) => {
  const svg = new DOMParser().parseFromString(readFileSync(join(folder, name), "utf8"), "image/svg+xml").documentElement;
  expect(svg.tagName).toBe("svg");
  const [left, top, width, height] = (svg.getAttribute("viewBox") ?? "").split(/\s+/).map(Number);
  const all = [...svg.querySelectorAll("*")];
  // A transform moves a shape, and this test does not calculate transforms.
  expect(all.filter((element) => element.hasAttribute("transform"))).toEqual([]);

  const shapes = all.filter((element) => element.tagName !== "g");
  expect(shapes.length).toBeGreaterThan(1);
  for (const shape of shapes) {
    const box = shapeBox(shape);
    const where = `${name}: ${shape.outerHTML}`;
    expect(box.left, where).toBeGreaterThanOrEqual(left);
    expect(box.top, where).toBeGreaterThanOrEqual(top);
    expect(box.right, where).toBeLessThanOrEqual(left + width);
    expect(box.bottom, where).toBeLessThanOrEqual(top + height);
  }
});
