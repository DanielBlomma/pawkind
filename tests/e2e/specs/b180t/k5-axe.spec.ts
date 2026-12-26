import { expect } from "@playwright/test";

import { setWidth, widths } from "../axeStates/scan";
import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { saveStatus } from "../b180/saved";
import { test } from "../consoleErrors";
import { applyTheme } from "../themes";
import { typeForGroup } from "./k2";
import { holdDemo } from "./lock";
import { scan } from "./scan";
import { words } from "./words";

for (const width of widths) {
  for (const locale of locales) {
    // K5: the states of the demo editor: Saving with the group, Saved with an accepted text, an empty part with its error.
    test(`${width} px ${locale}: K5 the editor has no serious axe issue in each state and theme`, async ({ page }) => {
      test.setTimeout(90_000);
      await setWidth(page, width);
      const s = await typeForGroup(page, locale);
      const { saving, saved } = s.t.DraftEditor.saveStatus;
      const end = await holdDemo(page);
      await s.field("title").fill(words[locale].title);
      await expect(saveStatus(page)).toHaveText(saving);
      await scan(page);
      await end();
      await expect(saveStatus(page)).toHaveText(saved);
      await s.use.click();
      await expect(s.panel.getByRole("button", { name: s.words.back })).toBeVisible();
      await expect(saveStatus(page)).toHaveText(saved);
      await scan(page);
      await applyTheme(page, "high-contrast");
      const pictures = await shots({ page }, s.panel);
      await setWidth(page, width);

      await s.field("story").fill("");
      await s.button(s.t.DraftEditor.send).click();
      await expect(s.main.getByRole("alert").first()).toBeVisible();
      await scan(page);
      writeShots(locale === "en" ? "k5" : "k5-ms", pictures, width);
    });
  }
}
