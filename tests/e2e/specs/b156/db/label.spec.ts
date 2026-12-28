import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { pictures } from "../../b22t/picture";
import { dropFile } from "../dropFile";
import { expectNeed } from "../label";
import { reviewOf, sentWithEvidence } from "../review";
import { test } from "./member";

/** B-156 criterion 4: the approval gives Verified need only with a stored file, in en and ms. */
for (const [locale, stored] of [["en", true], ["ms", true], ["en", false], ["ms", false]] as const) {
  test(`${locale}: an approval ${stored ? "with" : "without"} a stored file`, async ({ page, browser, shelter }) => {
    const title = `Kiki k4 ${locale} ${Date.now()}`;
    const id = await sentWithEvidence(page, locale, shelter, title);
    if (!stored) dropFile(id);
    const { page: queue, item, link, t, errors } = await reviewOf(browser, locale, title, shelter.moderator);
    await expect(link).toHaveCount(stored ? 1 : 0);
    if (!stored) await expectSeen(item.getByText(t.evidenceMissing, { exact: true }));
    await expect(item.getByText(t.evidenceHint)).toHaveCount(stored ? 1 : 0);
    await item.getByLabel(t.cause).selectOption("medical");
    await item.getByRole("button", { name: t.approve, exact: true }).click();
    await expect(queue.locator(".moderation-result")).toContainText(title);
    for (const shown of ["en", "ms"] as const) await expectNeed(page, shown, id, stored);
    if (locale === "en") await pictures(page, stored ? "k4" : "k4-no-file");
    expect(errors()).toEqual([]);
  });
}
