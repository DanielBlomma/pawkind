import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

// Without a width and a height, Firefox stretches the drawing in a canvas (the share image, B-143).
test.each(["cat.svg", "dog.svg"])("%s has a width and a height with the proportions of its viewBox", (name) => {
  const file = readFileSync(join(__dirname, "../../public/demo", name), "utf8");
  const svg = new DOMParser().parseFromString(file, "image/svg+xml").documentElement;
  expect(`0 0 ${svg.getAttribute("width")} ${svg.getAttribute("height")}`).toBe(svg.getAttribute("viewBox"));
});
