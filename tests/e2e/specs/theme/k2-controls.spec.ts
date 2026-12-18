import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { boundaryAndMark } from "./boundaryAndMark";
import { controlPixels } from "./controlPixels";
import { openDonateForm } from "./donateForm";
import { showSpecimens } from "./specimens";
import { selectTheme, themeNames } from "./themeSteps";

for (const theme of themeNames) {
  test(`K2: in theme ${theme}, each native checkbox and radio, also a disabled one, has a boundary and a checked mark with 3:1 or more`, async ({ page }) => {
    await openDonateForm(page);
    await selectTheme(page, theme);
    await showSpecimens(page);
    const controls = page.locator("main input[type=checkbox], main input[type=radio]");
    expect(await controls.count()).toBeGreaterThanOrEqual(9);
    const problems: string[] = [];
    for (const control of await controls.all()) {
      // The browser draws the native control, so the test reads the pixels of a picture of the control and 4 px around it.
      const result = boundaryAndMark(await controlPixels(page, control, 4), 4);
      const { name, checked } = await control.evaluate((input) => ({
        name: input.closest("label")?.textContent ?? "",
        checked: (input as HTMLInputElement).checked,
      }));
      if (result.boundary < 3) problems.push(`${name}: boundary ${result.boundary.toFixed(2)}:1`);
      if (checked && result.mark < 15) problems.push(`${name}: checked mark has ${result.mark} pixels with 3:1`);
    }
    expect(problems).toEqual([]);
  });
}
