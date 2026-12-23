import { expect } from "@playwright/test";

import { locales } from "../b19/login";
import { axeInEachTheme } from "../b62/axe";
import { test } from "../consoleErrors";
import { sendWithAxe } from "./axeSteps";
import { setTranslation } from "./db";
import { approveAsFood } from "./moderator";
import { hiddenAfterEach } from "../b66t/hide";

const hide = hiddenAfterEach();

/**
 * B-66 criterion 5 (#2126): the new steps pass axe in each theme, in en and ms. en: the translation is ready; ms: it
 * failed. So the queue and the pages show both states and both notes.
 */
for (const locale of locales) {
  test(`${locale}: the editor, the send, the queue item and the campaign pages pass axe`, async ({ page, browser }) => {
    test.setTimeout(240_000);
    const title = `Axe k5 ${locale} ${Date.now()}`;
    const id = hide(await sendWithAxe(page, locale, title));
    const other = locale === "en" ? "ms" : "en";
    if (locale === "en") setTranslation(id, "ms", { name: `Bantu ${title}`, purpose: "Pembedahan.", story: "Kucing." });
    const mod = await approveAsFood(browser, locale, title, (_, queue) => axeInEachTheme(queue));
    expect(mod.errors()).toEqual([]);
    for (const shown of [locale, other]) {
      await page.goto(`/${shown}/campaigns/${id}`);
      await expect(page.locator(".campaign-translation")).toHaveCount(shown === locale ? 0 : 1);
      await axeInEachTheme(page);
    }
  });
}
