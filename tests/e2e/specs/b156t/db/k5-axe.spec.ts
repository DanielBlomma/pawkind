import { expect } from "@playwright/test";

import { setWidth, widths } from "../../axeStates/scan";
import { expectSeen } from "../../axeStates/seen";
import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { approvedShelter } from "../../b22/steps";
import { queueItem } from "../../b26/moderator";
import { proof } from "../../b12t-proof";
import { applyTheme, themes } from "../../themes";
import { expectNoSeriousIssue } from "../axe";
import { scriptPdf } from "../files";
import { fileLink } from "../queue";
import { draftWith, draftWithoutFile, sendDraft } from "../send";

/** B-156 criterion 5: axe on the queue with a link to a file, and with a record that has no file, at the same time. */
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: the queue with and without a file has no serious axe issue in each theme and width`, async ({ page, browser, shelter }) => {
    test.setTimeout(120_000);
    await approvedShelter(page, locale, shelter);
    const [title, noFile] = [`Kiki axe ${Date.now()}`, `Momo axe ${Date.now()}`];
    await sendDraft(page, locale, await draftWith(page, locale, scriptPdf()), title);
    await sendDraft(page, locale, await draftWithoutFile(page, locale, scriptPdf()), noFile);
    const { page: queue, item, t, errors } = await reviewOf(browser, locale, title, shelter.moderator);
    const missing = queueItem(queue, noFile).getByText(t.evidenceMissing, { exact: true });
    const parts = [fileLink(item, locale, title, "PDF"), item.getByText(t.evidenceHint, { exact: true }), missing];
    for (const width of widths) {
      await setWidth(queue, width);
      for (const theme of themes) {
        await applyTheme(queue, theme);
        for (const part of parts) await expectSeen(part);
        await expectNoSeriousIssue(queue, theme, width);
      }
    }
    await applyTheme(queue, themes[0]);
    if (locale === "en") await proof(queue, "k5");
    expect(errors()).toEqual([]);
  });
}
