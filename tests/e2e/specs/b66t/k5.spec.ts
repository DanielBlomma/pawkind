import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { queueItem } from "../b26/moderator";
import { axeInEachTheme } from "../b62/axe";
import { translationJob } from "../b66/db";
import { moderator } from "../b83t/queue";
import { test } from "../consoleErrors";
import { sendWithAxe } from "./axeSend";
import { release } from "./hold";
import { approveItem, itemPictures, showsState } from "./queue";
import { axePages, sendSecond } from "./second";
import { titleOf } from "./stub";

/** B-66 criterion 5: axe in each theme, en and ms: the editor steps, the queue with each state, the campaign pages. */
for (const locale of locales) {
  test(`${locale}: the new steps pass axe in each theme`, async ({ page, browser }) => {
    test.setTimeout(400_000);
    const t = texts[locale];
    const [held, failed] = [titleOf("Stubhold", locale), titleOf("Stubfail", locale)];
    const id = await sendWithAxe(page, locale, held);
    await expect.poll(() => translationJob(id)).toEqual([["running", null]]);
    const second = await sendSecond(page, locale, failed, "failed");

    const mod = await moderator(browser, locale);
    const [one, two] = [queueItem(mod.page, held), queueItem(mod.page, failed)];
    await showsState(one, locale, "pending");
    await expect(one.getByRole("button", { name: t.Moderation.approve, exact: true })).toBeDisabled();
    await showsState(two, locale, "failed");
    await axeInEachTheme(mod.page);
    if (locale === "en") await itemPictures(one.locator(".moderation-translation"), "k5");
    release(held);
    await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", null]]);
    await mod.page.reload();
    await showsState(one, locale, "ready");
    await axeInEachTheme(mod.page);
    await approveItem(one, locale);
    await approveItem(two, locale);
    expect(mod.errors()).toEqual([]);
    await axePages(page, [id, second]);
  });
}
