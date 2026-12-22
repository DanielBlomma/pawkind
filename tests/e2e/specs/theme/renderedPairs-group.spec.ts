import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { contrastProblems } from "./contrast";
import { fixturePairs, svg } from "./fixturePairs";

const faults = (problems: string[]) => problems.filter((text) => /:1 at /.test(text)).map((text) => text.split(" at ")[0]);

test("K4: an icon and its background in a group with opacity use the colours that the browser paints", async ({ page }) => {
  // On black, the group at 0.6 paints the grey rect as #666666 and the white icon as #999999 (2.02:1).
  const group = '<g opacity="0.6"><rect width="24" height="24" fill="#AAAAAA"/><rect x="8" y="8" width="8" height="8" fill="#fff"/></g>';
  const pairs = await fixturePairs(page, `<div style="background:#000">${svg(group)}</div>`);
  expect(faults(contrastProblems("default", pairs))).toEqual(["ui #999999 on #666666 is 2.02:1"]);
});

test("K4: a paint that a filter inverts gives its pair", async ({ page }) => {
  const shapes = '<rect x="4" y="4" width="16" height="16" fill="#555555"/>';
  const pairs = await fixturePairs(page, svg(shapes, "filter:invert(1)"));
  expect(faults(contrastProblems("default", pairs))).toEqual(["ui #AAAAAA on #FFFFFF is 2.32:1"]);
});

test("K4: two painted colours with the same strongest change on one background both give a pair", async ({ page }) => {
  // The inverted copy (left) paints #D4D4D4 and the shape #2B2B2B, both on #666666 with the same change.
  const shapes =
    '<rect width="24" height="24" fill="#666666"/><use href="#mark" x="-10" style="filter:invert(1)"/>' +
    '<rect id="mark" x="14" y="8" width="6" height="8" fill="#2B2B2B"/>';
  const pairs = await fixturePairs(page, svg(shapes));
  const onGrey = pairs.filter((pair) => pair.measured === "rgb(102, 102, 102)").map((pair) => pair.painted);
  expect(onGrey).toEqual(expect.arrayContaining(["rgb(43, 43, 43)", "rgb(212, 212, 212)"]));
  expect(faults(contrastProblems("default", pairs))).toEqual(["ui #2B2B2B on #666666 is 2.47:1"]);
});
