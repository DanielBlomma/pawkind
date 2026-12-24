import { downPort } from "../b20t/down";
import { prepare } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { messages } from "../locale/texts";
import { locales, saveSettings, settingModes } from "../pages";
import { ownPages } from "./downOwn";
import { downPages } from "./downPages";
import { moderatorPages } from "./downSession";
import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "./scan";
import { expectSeen } from "./seen";

// B-138: the error state of each page that reads the API, in the API down run (down.config.ts).
test.skip(!downPort, "Only for the API down run (down.config.ts).");
test.use({ document404: true });

for (const width of widths) {
  for (const mode of settingModes) {
    for (const locale of locales) {
      for (const { path, seen, user, authOnly, act } of [...downPages, ...moderatorPages, ...ownPages]) {
        const outage = authOnly ? "only the session check of the API" : "the API down";
        test(`${width} px /${locale}${path} with ${outage}: no critical or serious axe issue (${mode.name})`, async ({ page }) => {
          const t = messages[locale];
          await setWidth(page, width);
          if (user) await user(page);
          await saveSettings(page, mode.storage);
          await prepare(page);
          await page.goto(`${authOnly ? process.env.B138_AUTH_ONLY_URL : ""}/${locale}${path}`);
          await page.waitForLoadState("networkidle");
          if (act) await act(page, t);
          for (const element of seen(page, t)) await expectSeen(element);
          await page.waitForLoadState("networkidle");
          await expectNoSeriousIssueInEachTheme(page);
        });
      }
    }
  }
}
