import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { approvedShelter } from "../../b22/steps";
import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { itemPictures } from "../../b66t/queue";
import { showsOnly } from "../../b83t/queue";
import { expectSameFile, patternPng, scriptPdf } from "../files";
import { downloaded, expectFocusRing, fileLink, tabTo } from "../queue";
import { draftWith, sendDraft } from "../send";

/** B-156 criterion 2: one link opens the file of the shelter, with the mouse and with the keyboard. */
for (const [locale, kind] of [["en", "PDF"], ["ms", "PNG"]] as const) {
  test(`${locale}: the moderator opens a ${kind} with the mouse, and with Tab and Enter`, async ({ page, browser, shelter }) => {
    await approvedShelter(page, locale, shelter);
    const file = kind === "PDF" ? scriptPdf() : await patternPng(page);
    const title = `Kiki opens ${locale} ${Date.now()}`;
    await sendDraft(page, locale, await draftWith(page, locale, file), title);

    const { page: queue, item, errors } = await reviewOf(browser, locale, title, shelter.moderator);
    const link = fileLink(item, locale, title, kind);
    await expectSeen(link);
    await expect(item.locator('a[href*="evidence"], a[download]')).toHaveCount(1);
    await showsOnly(item, locale, file);
    await expectSeen(item.locator(".moderation-evidence .moderation-text"));
    await expect(item.locator("img[src=x]")).toHaveCount(0);

    const byMouse = await downloaded(queue, link, () => link.click());
    await tabTo(queue, link);
    await expectFocusRing(link);
    if (locale === "en") await itemPictures(item, "k2");
    const byKeyboard = await downloaded(queue, link, () => queue.keyboard.press("Enter"));
    await expect(link).toBeFocused();

    for (const { name, bytes } of [byMouse, byKeyboard]) {
      expect(name).toBe(`evidence.${kind.toLowerCase()}`);
      await expectSameFile(queue, bytes, file);
    }
    expect(errors()).toEqual([]);
  });
}
