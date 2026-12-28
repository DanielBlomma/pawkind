import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { approvedShelter } from "../../b22/steps";
import { pictures } from "../../b22t/picture";
import { approveItem } from "../../b66t/queue";
import { scriptPdf } from "../files";
import { donorPage, donorSees } from "../labels";
import { draftWithoutFile, sendDraft } from "../send";
import { storageKey } from "../web";

/** B-156 criterion 4: the upload failed and the shelter sent the campaign, so the approval gives no Verified need. */
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: a campaign without a file shows no Verified need after the approval`, async ({ page, browser, shelter }) => {
    await approvedShelter(page, locale, shelter);
    const title = `Momo no file ${Date.now()}`;
    const id = await draftWithoutFile(page, locale, scriptPdf());
    await sendDraft(page, locale, id, title);
    expect(storageKey(id)).toBeNull();
    const { item, t, errors: queueErrors } = await reviewOf(browser, locale, title, shelter.moderator);
    await expectSeen(item.getByText(t.evidenceMissing, { exact: true }));
    await expect(item.getByText(t.evidenceHint)).toHaveCount(0);
    await approveItem(item, locale);

    const { donor, errors } = await donorPage(browser);
    for (const shown of ["ms", "en"] as const) await donorSees(donor, shown, id, ["new"], ["new"]);
    if (locale === "en") await pictures(donor, "k4-no-file");
    expect([...errors(), ...queueErrors()]).toEqual([]);
  });
}
