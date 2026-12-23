import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { openEdit } from "../../b75/edit";
import { locales } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import { saveSettings, settingModes } from "../../pages";
import { setTheme, themes } from "../../themes";

// B-75 criterion 5: the edit mode of a member with a new team card has no critical or serious axe issue, in en and
// ms, in each theme and setting mode, at 1280 and 390 CSS px. A new card with no name saves nothing.
for (const locale of locales) {
  test(`/${locale}: the edit mode of a member has no critical or serious axe issue at 1280 and 390`, async ({ page }) => {
    await logIn(page, makeMember("johor-furry-friends"), locale);
    for (const { name, storage } of settingModes) {
      await saveSettings(page, storage);
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 });
        const edit = await openEdit(page, `/${locale}/shelter/johor-furry-friends?edit=1`, locale);
        await edit.add.click();
        for (const theme of themes) {
          await setTheme(page, theme);
          expect(await seriousAxeTargets(page), `${name} ${width} ${theme}`).toEqual([]);
        }
      }
    }
  });
}
