import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { contrastProblems } from "./contrast";
import { renderedPairs } from "./renderedPairs";
import { selectTheme } from "./themeSteps";

// The final test of plan-b79: a filter paints a label icon white on cream (about 1.13:1), for each paint colour.
const contrastFaults = (problems: string[]) => problems.filter((text) => /:1 at /.test(text));

for (const width of [1280, 390]) {
  test(`K4: a label icon of /en/help that a filter makes white still fails the theme test at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/help");
    await selectTheme(page, "default");
    expect(contrastFaults(contrastProblems("default", await renderedPairs(page)))).toEqual([]);
    await page.locator("main .label-icon").first().evaluate((icon) => icon.classList.add("pk-white-probe"));
    await page.addStyleTag({ content: ".pk-white-probe { filter: brightness(0) invert(1) }" });
    const faults = contrastFaults(contrastProblems("default", await renderedPairs(page)));
    expect(faults.some((text) => text.startsWith("ui ") && text.includes("svg.label-icon pk-white-probe"))).toBe(true);
  });
}
