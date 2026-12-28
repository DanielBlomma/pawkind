import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { expectSeen } from "../../axeStates/seen";
import { proof } from "../../b12t-proof";
import { approvedShelter } from "../../b22/steps";
import { consoleErrors } from "../../consoleErrors";
import { apiFile, pdf } from "../api";
import { evidenceOf, expectSaved, makeDraft, toStep2 } from "../steps";
import { test } from "./member";

const status = (errors: string[]) => errors.map((error) => /status of (\d+) .*\/evidence$/.exec(error)?.[1]);

/** B-156: an upload with no sure answer keeps the draft, and Try again sends the same file. */
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: a failed upload shows the error and never "saved", and Try again saves the file`, async ({ page, shelter }) => {
    const errors = consoleErrors(page);
    await approvedShelter(page, locale, shelter);
    await toStep2(page, locale, pdf);
    await page.route("**/evidence", (route) => route.fulfill({ status: 502, json: {} }));
    const id = await makeDraft(page, locale);
    const { t, main, words } = evidenceOf(page, locale);
    await expectSeen(main.getByRole("alert").getByText(words.unknown));
    await expect(main.getByText(words.saved, { exact: true })).toHaveCount(0);
    expect((await apiFile(page, id)).status).toBe(404);
    await proof(page, `k1-unknown-${locale}`);
    expect(await seriousAxeTargets(page)).toEqual([]);
    await page.unroute("**/evidence");
    await main.getByRole("button", { name: t.DraftEditor.photoRetry }).click();
    await expectSaved(page, locale);
    expect((await apiFile(page, id)).bytes.equals(pdf.buffer)).toBe(true);
    expect(status(errors())).toEqual(["502"]);
  });
}
