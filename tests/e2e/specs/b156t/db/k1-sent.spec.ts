import { expect } from "@playwright/test";

import { approvedShelter } from "../../b22/steps";
import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { pdfBytes } from "../../pdfFile";
import { scriptPdf } from "../files";
import { draftWith, sendDraft } from "../send";
import { apiURL, baseURL, evidencePath, read, upload } from "../web";

/** B-156 criterion 1: after the send to the review, the file that the moderator opens cannot change. */
test("an upload after the send gives 409, and the member and the moderator read the first file", async ({ page, browser, shelter }) => {
  await approvedShelter(page, "en", shelter);
  const [file, title] = [scriptPdf(), `Kiki sent ${Date.now()}`];
  const id = await draftWith(page, "en", file);
  await sendDraft(page, "en", id, title);
  const { cookie, path } = await evidencePath(page, id);
  const moderator = (await reviewOf(browser, "en", title, shelter.moderator)).cookie;
  const other = { ...file, buffer: pdfBytes("a different file") };
  for (const address of [`${apiURL}${path}`, `${baseURL}/api${path}`]) {
    for (const again of [other, file]) expect(await upload(address, cookie, again)).toEqual([409, "Only a draft can get evidence"]);
  }
  const reads = [await read(`${apiURL}${path}`, cookie), await read(`${apiURL}/moderation/campaigns/${id}/evidence`, moderator)];
  for (const { status, bytes } of reads) expect([status, bytes.equals(file.buffer)]).toEqual([200, true]);
});
