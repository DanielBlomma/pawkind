import { expect } from "@playwright/test";

import { locales } from "../b19/login";
import { queueItem } from "../b26/moderator";
import { axeInEachTheme } from "../b62/axe";
import { translationJob } from "../b66/db";
import { moderator } from "../b83t/queue";
import { test } from "../consoleErrors";
import { sendWithAxe } from "./axeSend";
import { release } from "./hold";
import { approveItem, itemPictures, showsPending, showsState } from "./queue";
import { axePages, sendSecond } from "./second";
import { titleOf } from "./stub";
import { hiddenAfterEach } from "./hide";

const hide = hiddenAfterEach();

/** B-66 criterion 5: axe in each theme (en, ms): the editor steps, the queue in each state, the pages. */
for (const locale of locales) {
  test(`${locale}: the new steps pass axe in each theme`, async ({ page, browser }) => {
    test.setTimeout(400_000);
    const [held, failed] = [titleOf("Stubhold", locale), titleOf("Stubfail", locale)];
    const id = hide(await sendWithAxe(page, locale, held));
    await expect.poll(() => translationJob(id)).toEqual([["running", null]]);
    const second = hide(await sendSecond(page, locale, failed, "failed"));

    const mod = await moderator(browser, locale);
    const [one, two] = [queueItem(mod.page, held), queueItem(mod.page, failed)];
    await showsPending(one, locale);
    await showsState(two, locale, "failed");
    await axeInEachTheme(mod.page);
    if (locale === "en") await itemPictures(one.locator(".moderation-translation"), "k5");
    release(held);
    await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", null]]);
    await mod.page.reload();
    await showsState(one, locale, "ready");
    await axeInEachTheme(mod.page);
    for (const item of [one, two]) await approveItem(item, locale);
    expect(mod.errors()).toEqual([]);
    await axePages(page, [id, second]);
  });
}
