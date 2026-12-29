import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { expectSaved } from "../../b156/steps";
import { downloaded, fileLink } from "../../b156t/queue";
import { draftWith, sendDraft } from "../../b156t/send";
import { approvedShelter } from "../../b22/steps";
import { itemPictures } from "../../b66t/queue";
import { proof } from "../../b12t-proof";
import { locales } from "../../b75/shelter";
import { consoleErrors } from "../../consoleErrors";
import { largestPdf } from "../files";

// B-218 criterion 3: the evidence file of almost 5 MB saves in the web app, and the moderator opens the same file.
for (const locale of locales) {
  test(`${locale}: a PDF of one byte less than 5 MB saves, and the moderator opens it`, async ({ page, browser, shelter }) => {
    test.setTimeout(120_000);
    const errors = consoleErrors(page);
    await approvedShelter(page, locale, shelter);
    const file = largestPdf();
    const title = `Kiki 5 MB ${locale} ${Date.now()}`;
    const id = await draftWith(page, locale, file);
    await page.reload();
    await expectSaved(page, locale);
    if (locale === "en") await proof(page, "k3-evidence");
    await sendDraft(page, locale, id, title);

    const queue = await reviewOf(browser, locale, title, shelter.moderator);
    const link = fileLink(queue.item, locale, title, "PDF");
    await expectSeen(link);
    if (locale === "en") await itemPictures(queue.item, "k3-moderator");
    const { name, bytes } = await downloaded(queue.page, link, () => link.click());
    expect(name).toBe("evidence.pdf");
    expect(bytes.equals(file.buffer)).toBe(true);
    expect([...errors(), ...queue.errors()]).toEqual([]);
  });
}
