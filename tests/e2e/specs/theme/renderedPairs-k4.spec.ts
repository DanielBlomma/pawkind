import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { contrastProblems } from "./contrast";
import { fixturePairs, svg } from "./fixturePairs";

// A faint text, a faint icon, a faint horizontal line (a box height of 0) and a control with a faint border.
const body =
  '<p style="color:#AAAAAA">Faint text</p>' +
  svg('<path d="M4 4h16v16H4z" fill="#DDDDDD"/>') +
  svg('<line x1="0" y1="12" x2="24" y2="12" stroke="#CCCCCC" stroke-width="2"/>') +
  '<input aria-label="Name" style="border:2px solid #E0E0E0">';

/** The contrast faults of the theme test, without the place. */
const faults = (problems: string[]) => problems.filter((text) => /:1 at /.test(text)).map((text) => text.split(" at ")[0]);

test("K4: a visible text, icon or control border with too little contrast still fails the theme test", async ({ page }) => {
  expect(faults(contrastProblems("default", await fixturePairs(page, body))).sort()).toEqual([
    "text #AAAAAA on #FFFFFF is 2.32:1",
    "ui #CCCCCC on #FFFFFF is 1.61:1",
    "ui #DDDDDD on #FFFFFF is 1.36:1",
    "ui #E0E0E0 on #FFFFFF is 1.32:1",
  ]);
});

test("K2 K4: the contrast uses the measured background and the list uses the CSS background", async ({ page }) => {
  const shadow = svg('<rect x="8" y="8" width="8" height="8" fill="#AAAAAA"/>', "background:#000;box-shadow:inset 0 0 0 40px #fff");
  const pairs = await fixturePairs(page, shadow);
  expect(pairs.map(({ foreground, background, measured }) => [foreground, background, measured])).toEqual([
    ["rgb(170, 170, 170)", "rgb(0, 0, 0)", "rgb(255, 255, 255)"],
  ]);
  expect(faults(contrastProblems("default", pairs))).toEqual(["ui #AAAAAA on #FFFFFF is 2.32:1"]);
});
