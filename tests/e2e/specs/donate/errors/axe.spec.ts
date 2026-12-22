import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { test } from "../../consoleErrors";
import { saveSettings, settingModes } from "../../pages";
import { openRejected } from "./rejected";
import { setTheme, themes } from "../../themes";

const pay = {
  en: { radio: "DuitNow QR", button: "I have paid (simulated)" },
  ms: { radio: "DuitNow QR", button: "Saya sudah bayar (simulasi)" },
};

// The review page with the error of the API has no critical or serious axe issue in each theme and setting mode.
for (const mode of settingModes) {
  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} the review page with the rejected error passes axe in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await openRejected(page, locale, pay[locale]);
      for (const theme of themes) {
        await setTheme(page, theme);
        expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
