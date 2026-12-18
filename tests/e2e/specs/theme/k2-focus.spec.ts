import { expect } from "@playwright/test";

import { contrastRatio } from "../../../../packages/design-system/src/index";
import { test } from "../consoleErrors";
import { openDonateForm } from "./donateForm";
import { focusOf } from "./focus";
import { showSpecimens } from "./specimens";
import { hex, selectTheme, themeNames } from "./themeSteps";

for (const theme of themeNames) {
  test(`K2: in theme ${theme}, each control that the keyboard reaches has a focus outline with 3:1 or more`, async ({ page }) => {
    await openDonateForm(page);
    await selectTheme(page, theme);
    await showSpecimens(page);
    await page.locator("body").click({ position: { x: 1, y: 1 } });

    const reached: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const focus = await focusOf(page);
      if (!focus || reached.includes(focus.name)) break;
      reached.push(focus.name);
      expect(focus.style, focus.name).not.toBe("none");
      expect(focus.width, focus.name).toBeGreaterThanOrEqual(2);
      expect(contrastRatio(hex(focus.colour), hex(focus.background)), focus.name).toBeGreaterThanOrEqual(3);
    }
    // The header, the field with an error, the form controls and the footer, but not the disabled controls.
    expect(reached).toContainEqual(expect.stringContaining('input "Field with an error'));
    expect(reached).toContainEqual(expect.stringContaining("button"));
    expect(reached.filter((name) => name.includes("Disabled"))).toEqual([]);
    expect(reached.length).toBeGreaterThan(10);
  });
}
