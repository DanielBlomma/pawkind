import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { itemPictures } from "../../b66t/queue";
import { opens } from "../opens";
import { reviewOf, sentWithEvidence } from "../review";
import { test } from "./member";

/** B-156 criterion 2: one link opens the file with the mouse and with the keyboard, and the queue keeps its place. */
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: the moderator opens the evidence file from the queue`, async ({ page, browser, shelter }) => {
    const title = `Kiki k2 ${locale} ${Date.now()}`;
    const id = await sentWithEvidence(page, locale, shelter, title);
    const { page: queue, item, link, t, errors } = await reviewOf(browser, locale, title, shelter.moderator);
    await expectSeen(link);
    await expectSeen(item.getByText(t.evidenceHint, { exact: true }));
    await expect(link).toHaveAttribute("href", `/api/moderation/campaigns/${id}/evidence`);
    await expect(item.locator('a[href*="/evidence"]')).toHaveCount(1);
    // The text is one block, also on a narrow screen: the end of the text is not a column next to the name.
    await expect(link.locator(":scope > span")).toHaveText(await link.innerText());
    await item.getByLabel(t.reasonLabel).fill("My note");

    await link.scrollIntoViewIfNeeded();
    await opens(queue, () => link.click());
    await item.getByRole("link").filter({ hasNotText: "PDF" }).first().focus();
    await queue.keyboard.press("Shift+Tab");
    await expect(link).toBeFocused();
    const outline = await link.evaluate((element) => getComputedStyle(element));
    expect([outline.outlineStyle, parseFloat(outline.outlineWidth) >= 2]).toEqual(["solid", true]);
    await itemPictures(item, locale === "en" ? "k2" : "k2-ms");
    await opens(queue, () => queue.keyboard.press("Enter"));
    await expect(link).toBeFocused();
    await expect(item.getByLabel(t.reasonLabel)).toHaveValue("My note");
    expect(errors()).toEqual([]);
  });
}
