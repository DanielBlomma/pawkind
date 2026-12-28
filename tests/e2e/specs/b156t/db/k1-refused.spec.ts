import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { approvedShelter } from "../../b22/steps";
import { apiFile } from "../../b156/api";
import { evidenceOf, expectSaved, makeDraft, toStep2 } from "../../b156/steps";
import { test } from "../../b156/db/member";
import { consoleErrors } from "../../consoleErrors";
import { badFiles, textFile } from "../badFiles";
import { scriptPdf } from "../files";
import { apiURL, baseURL, evidencePath, storageKey, upload } from "../web";

/** B-156 criterion 1: the API reads the content. A refused file is not kept, and the member can select a good one. */
test("a text file and a GIF with the name of a PDF, and a file above 5 MB, are refused; then a PDF is saved", async ({ page, shelter }) => {
  const errors = consoleErrors(page);
  await approvedShelter(page, "en", shelter);
  await toStep2(page, "en", textFile);
  const id = await makeDraft(page, "en");
  const { main, field, words, errors: messages } = evidenceOf(page, "en");
  await expectSeen(main.getByText(messages.refused));
  await expect(main.getByText(words.saved, { exact: true })).toHaveCount(0);

  const { cookie, path } = await evidencePath(page, id);
  for (const address of [`${apiURL}${path}`, `${baseURL}/api${path}`]) {
    for (const { file, answer } of badFiles) expect(await upload(address, cookie, file)).toEqual(answer);
  }
  expect([(await apiFile(page, id)).status, storageKey(id)]).toEqual([404, null]);

  const good = scriptPdf();
  await field.setInputFiles(good);
  await expectSaved(page, "en");
  expect((await apiFile(page, id)).bytes.equals(good.buffer)).toBe(true);
  expect(errors()).toEqual([`Failed to load resource: the server responded with a status of 422 (Unprocessable Entity) ${baseURL}/api${path}`]);
});
