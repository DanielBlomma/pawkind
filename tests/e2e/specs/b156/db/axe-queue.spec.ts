import { expect } from "@playwright/test";

import { axeInEachTheme } from "../../b62/axe";
import { itemPictures } from "../../b66t/queue";
import { dropFile } from "../dropFile";
import { reviewOf, sentWithEvidence } from "../review";
import { test } from "./member";

/** B-156 criterion 5: axe on the queue with a stored file, then with a record without a file, in each theme. */
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: the queue with the evidence link passes axe`, async ({ page, browser, shelter }) => {
    test.setTimeout(120_000);
    const title = `Kiki k5 ${locale} ${Date.now()}`;
    const id = await sentWithEvidence(page, locale, shelter, title);
    const { page: queue, item, link, t, errors } = await reviewOf(browser, locale, title, shelter.moderator);
    await expect(link).toBeVisible();
    await axeInEachTheme(queue);
    if (locale === "en") await itemPictures(item, "k5");
    dropFile(id);
    await queue.reload();
    await expect(item.getByText(t.evidenceMissing, { exact: true })).toBeVisible();
    await expect(link).toHaveCount(0);
    await axeInEachTheme(queue);
    expect(errors()).toEqual([]);
  });
}
