import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { pairsOf, svg } from "./fixturePairs";

test("K2 K4: a mark on two backgrounds gives one pair for each background", async ({ page }) => {
  const halves = '<rect width="18" height="24" fill="#000"/><rect x="4" y="4" width="16" height="16" fill="#AAAAAA"/>';
  const pairs = await pairsOf(page, svg(halves));
  expect(pairs).toEqual(expect.arrayContaining(["ui #AAAAAA on #000000", "ui #AAAAAA on #FFFFFF"]));
});

test("K2: a path in a fully clipped group adds no pair", async ({ page }) => {
  const clip = '<clipPath id="corner"><rect width="2" height="2"/></clipPath>';
  expect(await pairsOf(page, svg(`${clip}<g clip-path="url(#corner)"><path d="M4 4h16v16H4z" fill="#CCCCCC"/></g>`))).toEqual([]);
});

test("K2: a mark in a scaled svg, in a nested svg and outside a visible overflow gives its pair", async ({ page }) => {
  const scaled = '<svg width="240" height="40" viewBox="0 0 24 4"><rect x="20" y="1" width="2" height="2" fill="#CCCCCC"/></svg>';
  const nested = svg('<svg x="12" y="12" width="12" height="12" viewBox="0 0 2 2"><rect x="1" y="1" width="1" height="1" fill="#BBBBBB"/></svg>');
  const overflow = svg('<rect x="30" y="0" width="10" height="10" fill="#DDDDDD"/>', "overflow:visible");
  expect((await pairsOf(page, scaled + nested + overflow)).sort()).toEqual([
    "ui #BBBBBB on #FFFFFF",
    "ui #CCCCCC on #FFFFFF",
    "ui #DDDDDD on #FFFFFF",
  ]);
});

test("K2: a scaled stroke at the top of the viewport gives its pair", async ({ page }) => {
  const top = '<svg width="240" height="240" viewBox="0 0 24 24" style="display:block"><path d="M0 0.5h24" stroke="#CCCCCC"/></svg>';
  expect(await pairsOf(page, `<div style="margin-top:-8px">${top}</div>`)).toEqual(["ui #CCCCCC on #FFFFFF"]);
});
