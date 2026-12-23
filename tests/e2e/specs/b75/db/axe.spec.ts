import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { test } from "../../consoleErrors";
import { saveSettings, settingModes } from "../../pages";
import { setTheme, themes } from "../../themes";
import { openEdit } from "../edit";
import { locales } from "../shelter";

// B-75 criterion 5: the edit mode of a member, with a new card, has no serious axe issue in en and ms and each theme.
for (const locale of locales) {
  test(`/${locale}: the edit mode of a member has no critical or serious axe issue in each theme`, async ({ page }) => {
    await logIn(page, makeMember("island-animal-rescue"), locale);
    for (const { name, storage } of settingModes) {
      await saveSettings(page, storage);
      const edit = await openEdit(page, `/${locale}/shelter/island-animal-rescue?edit=1`, locale);
      await edit.add.click();
      for (const theme of themes) {
        await setTheme(page, theme);
        expect(await seriousAxeTargets(page), `${name} ${theme}`).toEqual([]);
      }
    }
  });
}
