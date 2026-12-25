import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { auditEvents } from "../b22/db";
import { previewTitle } from "../b22/editor";
import { takePictures } from "../proofSteps";
import { campaignState, expectNotPublic } from "./state";
import { sendButton } from "../b22/send";

/**
 * The preview shows the AI text, but the campaign is still not public and has no new revision. Then Send to the moderator
 * saves the text as revision 2 and sends it (status in_review, #2715), with the audit events of the member.
 */
export async function previewAndApprove(page: Page, locale: Loc, id: string, email: string, ai: string[], name: string) {
  await expect(previewTitle(page)).toHaveText(ai[0]);
  const send = await sendButton(page, locale);
  await expectNotPublic(page, locale, id, 1);
  await takePictures(page, `${name}-preview`);
  await send.click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  const parts = { title: ai[0], story: ai[1], need: ai[2] };
  expect(campaignState(id)).toEqual({ status: "in_review", count: 2, parts });
  const actions = ["campaign.create", "campaign.edit", "campaign.publish"];
  expect(auditEvents(id)).toEqual([1, 2, 2].map((revision, i) => [actions[i], revision, email]));
}
