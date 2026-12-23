import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { test } from "../consoleErrors";
import { setTheme, themes } from "../themes";
import { fill, locales, openKit, posts, texts } from "./kit";

// K6: no critical or serious axe issue with the Share kit open, after a copy, in en and ms and in each theme.
for (const locale of locales) {
  test(`/${locale}: the open Share kit has no serious axe issue in each theme`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-write"]);
    await openKit(page, locale);
    const t = texts[locale].ShareKit;
    await posts(page).first().getByRole("button", { name: fill(t.copy, { network: "Facebook" }) }).click();
    await expect(posts(page).first().locator(".share-kit-note")).not.toHaveText("");
    for (const theme of themes) {
      await setTheme(page, theme);
      expect(await seriousAxeTargets(page), theme).toEqual([]);
    }
  });
}
