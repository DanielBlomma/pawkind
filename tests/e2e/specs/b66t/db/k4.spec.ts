import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { expectSabahRow } from "../../b158t/sabahRow";
import { test } from "../../b66/restore";
import { approveReady } from "../approve";
import { donorSees } from "../donor";
import { sendWithoutStep } from "../send";
import { source, stubDraft, titleOf } from "../stub";
import { storedLanguages } from "../texts";

/** B-66 criterion 4: the worker translates (model stub), the moderator approves, donors see it in en and ms. */
for (const locale of locales) {
  test(`${locale} original: the approved campaign shows on Discover and its page in en and ms`, async ({ page, browser }) => {
    test.setTimeout(180_000);
    const other = locale === "en" ? "ms" : "en";
    const title = titleOf("Stubok", locale);
    const id = await stubDraft(page, locale, title);
    await sendWithoutStep(page, locale, id, null);
    expect(storedLanguages(id)).toEqual([[["en", "ms"], ["en", "ms"], ["en", "ms"]]]);
    await approveReady(browser, locale, id, title, source[other].story);
    await expectSabahRow(page, locale, id);
    const stories = { [locale]: source[locale].story, [other]: source[other].story } as Record<"en" | "ms", string>;
    await donorSees(page, locale, id, title, stories);
  });
}
