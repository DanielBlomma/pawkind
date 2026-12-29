import { expect } from "@playwright/test";

import { approvedShelter } from "../../b22/steps";
import { apiFile } from "../../b156/api";
import { test as evidenceTest } from "../../b156/db/member";
import { expectSaved as expectEvidence, makeDraft, toStep2 } from "../../b156/steps";
import { test as photoTest } from "../../b197/member";
import { expectSaved as expectPhoto, openWithPerson } from "../../b197t/editor";
import { realPhoto } from "../../b197t/realPhoto";
import { consoleErrors } from "../../consoleErrors";
import { pdfBytes } from "../../pdfFile";

/** The form around the file must also go through the limit of the request (6 MB). */
const almost5MB = 5 * 1024 * 1024 - 1024;

evidenceTest("a PDF of almost 5 MB is saved through the web app", async ({ page, shelter }) => {
  const errors = consoleErrors(page);
  await approvedShelter(page, "en", shelter);
  // The other parts of the PDF are less than 1 KB, so the file stays below 5 MB.
  const buffer = pdfBytes("x".repeat(almost5MB));
  await toStep2(page, "en", { name: "vet.pdf", mimeType: "application/pdf", buffer });
  const id = await makeDraft(page, "en");
  await expectEvidence(page, "en");
  expect((await apiFile(page, id)).bytes.equals(buffer)).toBe(true);
  expect(errors()).toEqual([]);
});

photoTest("a photo of almost 5 MB is saved through the web app", async ({ page, own }) => {
  const errors = consoleErrors(page);
  await openWithPerson(page, own, "en");
  const photo = await realPhoto(page, "jpeg", 1200, 900);
  const buffer = Buffer.concat([photo.buffer, Buffer.alloc(almost5MB - photo.buffer.length)]);
  await expectPhoto(page, "en", { ...photo, buffer });
  expect(errors()).toEqual([]);
});
