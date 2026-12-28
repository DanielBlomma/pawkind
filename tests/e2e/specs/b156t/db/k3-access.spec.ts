import { expect } from "@playwright/test";

import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { approvedShelter } from "../../b22/steps";
import { stored } from "../../b22t/db";
import { approveItem } from "../../b66t/queue";
import { pdfBytes } from "../../pdfFile";
import { expectAccess, expectNoUpload } from "../access";
import { scriptPdf } from "../files";
import { draftWith, sendDraft } from "../send";
import { session, withStrangers } from "../users";
import { apiURL, baseURL, evidencePath, read } from "../web";

/** B-156 criterion 3: before the send, in the review and after the approval, only the member and the moderator get the file. */
test("a donor, a visitor and a member of another shelter cannot open the file", async ({ page, browser, shelter }) => {
  test.setTimeout(90_000);
  await approvedShelter(page, "en", shelter);
  const [file, title] = [scriptPdf(), `Kiki closed ${Date.now()}`];
  const id = await draftWith(page, "en", file);
  const { cookie: member, path } = await evidencePath(page, id);
  const moderator = await session("/auth/login", shelter.moderator);

  await withStrangers(async (strangers) => {
    const users = { visitor: "", ...strangers, member, moderator };
    const access = async (status: string) => {
      expect(stored(id).status).toBe(status);
      await expectAccess(users, path, id, file);
    };
    await expectNoUpload(users, path, { ...file, buffer: pdfBytes("from a stranger") });
    await access("draft");
    await sendDraft(page, "en", id, title);
    await access("in_review");
    await approveItem((await reviewOf(browser, "en", title, shelter.moderator)).item, "en");
    await access("published");
    for (const base of [apiURL, `${baseURL}/api`]) {
      expect((await read(`${base}/moderation/campaigns/${id}x/evidence`, moderator)).status).toBe(404);
    }
    expect((await read(`${apiURL}${path.replace(id, `${id}x`)}`, member)).status).toBe(404);
  });
});
