import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { contrastProblems } from "./contrast";
import { fixturePairs, svg } from "./fixturePairs";
import { renderedPairs } from "./renderedPairs";
import { selectTheme } from "./themeSteps";

// The final test of plan-b79: an opacity makes a dark icon faint. The browser paints it at about 1.2:1 on white.
const contrastFaults = (problems: string[]) => problems.filter((text) => /:1 at /.test(text));

test("K4: an svg icon that an opacity makes faint still fails the theme test", async ({ page }) => {
  const icon = svg('<path d="M4 12h16M12 4v16" stroke="#000" stroke-width="4"/>', "opacity:0.1");
  const faults = contrastFaults(contrastProblems("default", await fixturePairs(page, icon)));
  expect(faults).toEqual([expect.stringMatching(/^ui #[0-9A-F]{6} on #FFFFFF is 1\.\d\d:1 at /)]);
});

test("K4: a label icon of /en/help that an opacity makes faint still fails the theme test", async ({ page }) => {
  await page.goto("/en/help");
  await selectTheme(page, "default");
  await page.addStyleTag({ content: "main .label-icon { opacity: 0.1 }" });
  const faults = contrastFaults(contrastProblems("default", await renderedPairs(page)));
  expect(faults.some((text) => text.startsWith("ui ") && text.includes("svg.label-icon"))).toBe(true);
});
