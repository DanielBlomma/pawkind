import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { photo } from "../../b12t";
import { proof } from "../../b12t-proof";
import { approvedShelter } from "../../b22/steps";
import { consoleErrors } from "../../consoleErrors";
import { apiFile, isUpload, pdf } from "../api";
import { evidenceOf, expectSaved, makeDraft, toStep2 } from "../steps";
import { test } from "./member";

/** B-156 criterion 1: the file of the form goes to the API with the draft, and the member sees that it is saved. */
for (const [locale, kind] of [["en", "pdf"], ["ms", "photo"]] as const) {
  test(`${locale}: the ${kind} of the form is a private file in the API, and a reload still says saved`, async ({ page, shelter }) => {
    const errors = consoleErrors(page);
    await approvedShelter(page, locale, shelter);
    const file = kind === "pdf" ? pdf : await photo(page);
    const uploads: string[] = [];
    page.on("request", (request) => isUpload(request) && uploads.push(request.url()));
    await toStep2(page, locale, file);
    const { t, main, field, words } = evidenceOf(page, locale);
    await expect(field).toHaveAccessibleDescription(new RegExp(t.NewCampaign.evidenceHintOwn));
    await proof(page, `k1-form-${locale}`);
    expect(uploads).toEqual([]);

    const id = await makeDraft(page, locale);
    await expectSaved(page, locale);
    await expectSeen(main.getByText(words.private));
    await proof(page, `k1-saved-${locale}`);
    const kept = await apiFile(page, id);
    expect([kept.status, kept.type]).toEqual([200, file.mimeType]);
    // The API makes a photo new, without its metadata (B-23). A PDF stays as it is.
    expect(kept.bytes.equals(file.buffer)).toBe(kind === "pdf");
    expect(kept.bytes.subarray(0, 4)).toEqual(file.buffer.subarray(0, 4));

    await page.reload();
    await expectSaved(page, locale);
    expect(uploads).toHaveLength(1);
    expect(errors()).toEqual([]);
  });
}
