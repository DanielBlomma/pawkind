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

/** B-156: only the API reads the content of the file, so its refusal shows on the draft page. */
test("the API refuses a PDF that is not valid: the draft page asks for another file", async ({ page, shelter }) => {
  const errors = consoleErrors(page);
  await approvedShelter(page, "en", shelter);
  await toStep2(page, "en", { ...pdf, buffer: Buffer.from("%PDF-1.4\n%%EOF\n") });
  const id = await makeDraft(page, "en");
  const { main, field, errors: words } = evidenceOf(page, "en");
  await expectSeen(main.getByText(words.refused));
  await proof(page, "k1-refused");
  expect(await seriousAxeTargets(page)).toEqual([]);
  await field.setInputFiles(pdf);
  await expectSaved(page, "en");
  expect((await apiFile(page, id)).status).toBe(200);
  expect(status(errors())).toEqual(["422"]);
});
