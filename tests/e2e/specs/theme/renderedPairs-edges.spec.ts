import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pairsOf, svg } from "./fixturePairs";

test("K2 K4: a shape that covers its pixels less on a second background still gives that pair", async ({ page }) => {
  const shapes = '<rect width="12" height="24" fill="#000"/><path fill="#AAAAAA" d="M2 2h8v8H2zM15 2h0.1v20h-0.1z"/>';
  const pairs = await pairsOf(page, svg(shapes));
  expect(pairs).toEqual(expect.arrayContaining(["ui #AAAAAA on #000000", "ui #AAAAAA on #FFFFFF"]));
});

test("K2: a paint on the first row of the viewport gives its pair", async ({ page }) => {
  const row = '<svg width="80" height="1" style="display:block"><rect width="80" height="1" fill="#CCCCCC"/></svg>';
  expect(await pairsOf(page, `<div style="margin-top:-8px">${row}</div>`)).toEqual(["ui #CCCCCC on #FFFFFF"]);
});
