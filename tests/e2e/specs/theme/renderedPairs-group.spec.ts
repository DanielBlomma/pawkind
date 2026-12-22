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
