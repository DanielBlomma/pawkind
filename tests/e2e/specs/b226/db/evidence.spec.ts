import { expect } from "@playwright/test";

import { apiFile } from "../../b156/api";
import { test } from "../../b156/db/member";
import { expectSaved, makeDraft, toStep2 } from "../../b156/steps";
import { approvedShelter } from "../../b22/steps";
import { consoleErrors } from "../../consoleErrors";
import { almost5MB, largePdf } from "../files";

/** B-226 criterion 3: the web app sends an evidence file of almost 5 MB to the API with no change. */
test("an evidence file of almost 5 MB is saved with the same bytes", async ({ page, shelter }) => {
  const errors = consoleErrors(page);
  await approvedShelter(page, "en", shelter);
  const file = largePdf();
  expect(Math.abs(file.buffer.length - almost5MB)).toBeLessThan(100);

  await toStep2(page, "en", file);
  const id = await makeDraft(page, "en");
  await expectSaved(page, "en");

  const kept = await apiFile(page, id);
  expect([kept.status, kept.type]).toEqual([200, file.mimeType]);
  expect(kept.bytes.equals(file.buffer)).toBe(true);
  expect(errors()).toEqual([]);
});
