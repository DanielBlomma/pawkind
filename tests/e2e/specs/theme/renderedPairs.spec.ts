import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { fixturePairs, pairsOf, svg } from "./fixturePairs";

// Proof 2: a brown circle fills the svg, and a white arrow is on the circle.
const arrow = svg(
  '<circle cx="12" cy="12" r="12"/><path d="M7 12h9m-3-3 3 3-3 3" fill="none" stroke="currentColor" stroke-width="2"/>',
  "color:white;fill:#4D2E00",
);

test("K1: a fully transparent border adds no colour pair", async ({ page }) => {
  const box = "width:80px;height:80px;border:1px solid";
  const body = `<div style="${box} transparent"></div><div style="${box} color(srgb 1 0 0 / 0)"></div>`;
  expect(await fixturePairs(page, body)).toEqual([]);
});

test("K2: the fill and the stroke of the svg have their actual backgrounds", async ({ page }) => {
  expect((await pairsOf(page, arrow)).sort()).toEqual(["ui #4D2E00 on #FFFFFF", "ui #FFFFFF on #4D2E00"]);
});

test("K2: a mark in the hole of a ring has the background of the svg", async ({ page }) => {
  const ring = '<path fill-rule="evenodd" d="M0 12a12 12 0 1 0 24 0a12 12 0 1 0-24 0zM6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0z"/>';
  const mark = '<rect x="10" y="10" width="4" height="4" fill="#fff"/>';
  expect((await pairsOf(page, svg(ring + mark, "fill:#4D2E00"))).sort()).toEqual(["ui #4D2E00 on #FFFFFF", "ui #FFFFFF on #FFFFFF"]);
});

test("K2: a paint that the browser does not paint adds no pair", async ({ page }) => {
  const shapes =
    '<rect width="24" height="24" fill="#4D2E00" fill-opacity="0"/>' +
    '<line x1="0" y1="6" x2="24" y2="6" stroke="red" stroke-opacity="0"/>' +
    '<line x1="0" y1="18" x2="24" y2="18" stroke="red" stroke-width="0"/>';
  expect(await pairsOf(page, svg(shapes, "fill:none"))).toEqual([]);
});

test("K3: the svg proof has no white on white pair", async ({ page }) => {
  expect(await pairsOf(page, arrow)).not.toContain("ui #FFFFFF on #FFFFFF");
});
