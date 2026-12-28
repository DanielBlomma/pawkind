import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { proof } from "../../b12t-proof";
import { approvedShelter } from "../../b22/steps";
import { apiFile } from "../../b156/api";
import { evidenceOf, expectSaved, makeDraft, toStep2 } from "../../b156/steps";
import { test } from "../../b156/db/member";
import { consoleErrors } from "../../consoleErrors";
import { expectSameFile, patternPng, scriptPdf } from "../files";
import { storageKey } from "../web";

/** B-156 criterion 1: the member adds a PDF or a photo in the editor, and the API keeps it as a private file. */
for (const [locale, kind] of [["en", "PDF"], ["ms", "photo"]] as const) {
  test(`${locale}: a ${kind} of the member is a private file in the API`, async ({ page, shelter }) => {
    const errors = consoleErrors(page);
    await approvedShelter(page, locale, shelter);
    const file = kind === "PDF" ? scriptPdf() : await patternPng(page);
    const { t, main, field, words } = evidenceOf(page, locale);
    await toStep2(page, locale, file);
    await expect(field).toHaveAccessibleDescription(new RegExp(t.NewCampaign.evidenceHintOwn));
    await expectSeen(main.getByText(file.name));
    const id = await makeDraft(page, locale);
    await expectSaved(page, locale);
    await expectSeen(main.getByText(words.private, { exact: true }));
    if (kind === "PDF") await proof(page, "k1");

    const kept = await apiFile(page, id);
    expect([kept.status, kept.type]).toEqual([200, file.mimeType]);
    await expectSameFile(page, kept.bytes, file);
    expect(storageKey(id)).toMatch(/^shelters\/[0-9a-f-]{36}\/campaigns\/[0-9a-f-]{36}\/evidence$/);
    expect(errors()).toEqual([]);
  });
}
