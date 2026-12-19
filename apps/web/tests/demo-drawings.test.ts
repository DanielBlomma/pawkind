import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

import { shapeBox } from "./demo-drawings/shape";

const folder = join(__dirname, "../public/demo");
const drawings = readdirSync(folder).filter((name) => name.endsWith(".svg"));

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
