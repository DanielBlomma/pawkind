import { expect, type Page } from "@playwright/test";

import { cutContent } from "./cut";
import { cutFileFields } from "./fileField";
import { imageFaults } from "./images";
import { textOutsideOfPage } from "./outside";
import { overlaps } from "./overlap";
import { smallTargets } from "./targets";

/** The layout checks of B-51 criterion 4, in the default and the high-contrast theme. */
export async function checkEachTheme(page: Page) {
  const select = page.getByRole("banner").getByRole("combobox");
  for (const theme of ["default", "high-contrast"]) {
    await select.selectOption(theme);
    const where = `theme ${theme}`;
    expect.soft(await page.evaluate(cutContent), where).toEqual({ scroll: 0, cut: [] });
    expect.soft(await page.evaluate(textOutsideOfPage), where).toEqual([]);
    expect.soft(await page.evaluate(cutFileFields), where).toEqual([]);
    expect.soft(await page.evaluate(overlaps), where).toEqual([]);
    expect.soft(await page.evaluate(imageFaults), where).toEqual([]);
    expect.soft(await page.evaluate(smallTargets), where).toEqual([]);
  }
}
