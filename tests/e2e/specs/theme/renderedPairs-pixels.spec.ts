import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pairsOf, svg } from "./fixturePairs";

const mark = '<rect x="10" y="10" width="4" height="4" fill="#fff"/>';

test("K2 K4: a thin frame paints its fill, also where a fixed grid misses it", async ({ page }) => {
  const frame = '<path fill-rule="evenodd" fill="#CCCCCC" d="M0 0h24v24H0zM1 1v22h22V1z"/>';
  expect(await pairsOf(page, svg(frame))).toEqual(["ui #CCCCCC on #FFFFFF"]);
});

test("K2: a rect in a clipped group is not the background of a mark", async ({ page }) => {
  const clip = '<clipPath id="none"><rect width="1" height="1"/></clipPath>';
  const group = `<g clip-path="url(#none)"><rect width="24" height="24" fill="#4D2E00"/></g>`;
  expect(await pairsOf(page, svg(clip + group + mark))).toContain("ui #FFFFFF on #FFFFFF");
});

test("K2: an empty path and a zero-length path with a butt cap paint no stroke; a round cap paints", async ({ page }) => {
  const empty = '<path d="" stroke="#CCCCCC" stroke-width="2"/><path d="M12 6" stroke="#CCCCCC" stroke-width="2"/>';
  const butt = '<path d="M12 12h0" stroke="#AAAAAA" stroke-width="4" stroke-linecap="butt"/>';
  const round = '<path d="M12 18h0" stroke="#767676" stroke-width="4" stroke-linecap="round" fill="none"/>';
  expect(await pairsOf(page, svg(empty + butt + round, "fill:none"))).toEqual(["ui #767676 on #FFFFFF"]);
});
