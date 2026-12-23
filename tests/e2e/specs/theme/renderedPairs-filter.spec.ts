import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { contrastProblems } from "./contrast";
import { renderedPairs } from "./renderedPairs";
import { selectTheme } from "./themeSteps";

// The final test of plan-b79: a filter paints a label icon light grey (#E6E6E6) on the white Help card (about 1.25:1),
// for each paint colour. B-78 T6 put the icons in a white card, where a white icon changes no pixel.
const contrastFaults = (problems: string[]) => problems.filter((text) => /:1 at /.test(text));

for (const width of [1280, 390]) {
  test(`K4: a label icon of /en/help that a filter makes light grey still fails the theme test at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/help");
    await selectTheme(page, "default");
    expect(contrastFaults(contrastProblems("default", await renderedPairs(page)))).toEqual([]);
    await page.locator("main .label-icon").first().evaluate((icon) => icon.classList.add("pk-grey-probe"));
    await page.addStyleTag({ content: ".pk-grey-probe { filter: brightness(0) invert(0.9) }" });
    const faults = contrastFaults(contrastProblems("default", await renderedPairs(page)));
    expect(faults.some((text) => text.startsWith("ui ") && text.includes("svg.label-icon pk-grey-probe"))).toBe(true);
  });
}
