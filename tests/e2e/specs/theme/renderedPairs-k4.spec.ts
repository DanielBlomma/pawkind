import { expect } from "@playwright/test";

import { contrastRatio } from "../../../../packages/design-system/src/index";
import { test } from "../consoleErrors";
import { fixturePairs, svg } from "./fixturePairs";
import { hex } from "./themeSteps";

// A faint text, a faint icon, a faint horizontal line (a box height of 0) and a control with a faint border.
const body =
  '<p style="color:#AAAAAA">Faint text</p>' +
  svg('<path d="M4 4h16v16H4z" fill="#DDDDDD"/>') +
  svg('<line x1="0" y1="12" x2="24" y2="12" stroke="#CCCCCC" stroke-width="2"/>') +
  '<input aria-label="Name" style="border:2px solid #E0E0E0">';

test("K4: a visible text, icon or control border with too little contrast still gives its pair", async ({ page }) => {
  const low = (await fixturePairs(page, body))
    .filter((pair) => contrastRatio(hex(pair.foreground), hex(pair.background)) < (pair.kind === "text" ? 4.5 : 3))
    .map((pair) => `${pair.kind} ${hex(pair.foreground)} on ${hex(pair.background)} at ${pair.where.split(".")[0]}`);
  expect([...new Set(low)].sort()).toEqual([
    "text #AAAAAA on #FFFFFF at p",
    "ui #CCCCCC on #FFFFFF at line",
    "ui #DDDDDD on #FFFFFF at path",
    "ui #E0E0E0 on #FFFFFF at input",
  ]);
});
