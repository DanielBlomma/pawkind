import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { pictures } from "../b22t/picture";
import { test } from "../consoleErrors";
import { setTranslation } from "./db";
import { approveAsFood } from "./moderator";
import { openFromDiscover } from "./public";
import { draftWithTitle, send } from "./steps";
import { hiddenAfterEach } from "../b66t/hide";

const hide = hiddenAfterEach();

/** B-66 criterion 4: after the approval, Discover and the campaign page show the campaign in en and ms. */
test("the approved campaign shows on Discover and on its page in en and ms, with the place and the photo", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const title = `Kiki k4 ${Date.now()}`;
  const ms = { name: `Bantu ${title}`, purpose: "Pembedahan mata untuk Kiki.", story: "Kiki ialah seekor kucing." };
  const id = hide(await draftWithTitle(page, "en", title));
  await send(page, "en", title, id);
  setTranslation(id, "ms", ms);
  const mod = await approveAsFood(browser, "en", title, async (item) => {
    await expect(item.getByText(ms.story)).toHaveAttribute("lang", "ms");
  });
  expect(mod.errors()).toEqual([]);

  for (const locale of locales) {
    await openFromDiscover(page, locale, id, locale === "en" ? title : ms.name);
    const note = page.locator(".campaign-translation");
    if (locale === "en") await expect(note).toHaveCount(0);
    else {
      await expect(page.getByRole("main")).toContainText(ms.story);
      await expect(note).toContainText(texts.ms.Campaign.translated.replace("{language}", "English"));
      await expect(note.getByRole("link")).toHaveAttribute("href", `/en/campaigns/${id}`);
      await pictures(page, "k4");
    }
  }
});
