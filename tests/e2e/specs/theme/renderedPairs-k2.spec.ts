import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pairsOf, svg } from "./fixturePairs";

// A white cross in a gap of the same form in a brown path. The path covers the four corners of the cross.
const gap = '<path fill-rule="evenodd" fill="#4D2E00" d="M0 0h24v24H0zM10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>';
const cross = '<path fill="#fff" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/>';
const mark = '<rect x="10" y="10" width="4" height="4" fill="#fff"/>';
const brown = '<rect width="24" height="24" fill="#4D2E00"';

test("K2: a mark in a gap of a path has the background of the svg", async ({ page }) => {
  expect((await pairsOf(page, svg(gap + cross))).sort()).toEqual(["ui #4D2E00 on #FFFFFF", "ui #FFFFFF on #FFFFFF"]);
});

test("K2: a hidden shape is not a pair and not a background", async ({ page }) => {
  expect(await pairsOf(page, svg(`${brown} visibility="hidden"/>${mark}`))).toEqual(["ui #FFFFFF on #FFFFFF"]);
  expect(await pairsOf(page, svg(`<g opacity="0">${brown}/></g>${mark}`))).toEqual(["ui #FFFFFF on #FFFFFF"]);
});

test("K2: a line and a straight path give only their stroke", async ({ page }) => {
  const line = '<line x1="0" y1="12" x2="24" y2="12" stroke="#CCCCCC" stroke-width="2"/>';
  const bar = '<path d="M12 4v10M12 18h.01" stroke="#767676" stroke-width="2"/>';
  expect(await pairsOf(page, svg(line + bar))).toEqual(["ui #CCCCCC on #FFFFFF", "ui #767676 on #FFFFFF"]);
});
