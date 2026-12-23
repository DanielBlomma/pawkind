import { expect, type Page } from "@playwright/test";

import { cutContent } from "./cut";
import { cutFileFields } from "./fileField";
import { demoLabelFaults } from "./demoLabels";
import { imageFaults } from "./images";
import { textOutsideOfPage } from "./outside";
import { overlaps } from "./overlap";
import { smallTargets } from "./targets";
import { setTheme } from "../themes";

/** The layout checks of B-51 criterion 4, in the default and the high-contrast theme. */
export async function checkEachTheme(page: Page) {
  for (const theme of ["default", "high-contrast"]) {
    await setTheme(page, theme);
    const where = `theme ${theme}`;
    expect.soft(await page.evaluate(cutContent), where).toEqual({ scroll: 0, cut: [] });
    expect.soft(await page.evaluate(textOutsideOfPage), where).toEqual([]);
    expect.soft(await page.evaluate(cutFileFields), where).toEqual([]);
    expect.soft(await page.evaluate(overlaps), where).toEqual([]);
    expect.soft(await page.evaluate(imageFaults), where).toEqual([]);
    expect.soft(await page.evaluate(demoLabelFaults), where).toEqual([]);
    expect.soft(await page.evaluate(smallTargets), where).toEqual([]);
  }
}
