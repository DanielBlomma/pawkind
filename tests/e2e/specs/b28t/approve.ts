import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { auditEvents } from "../b22/db";
import { previewTitle } from "../b22/editor";
import { takePictures } from "../proofSteps";
import { campaignState, expectNotPublic } from "./state";

/**
 * Preview shows the AI text and saves it as revision 2, but the campaign is still not public. Then Approve and publish
 * sends revision 2 (status in_review, #2715), with the audit events of the member.
 */
export async function previewAndApprove(page: Page, locale: Loc, id: string, email: string, ai: string[], name: string) {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await main.getByRole("button", { name: t.preview }).click();
  await expect(previewTitle(page)).toHaveText(ai[0]);
  await expect(main.getByRole("button", { name: t.approve })).toBeVisible();
  await expectNotPublic(page, locale, id, 2);
  await takePictures(page, `${name}-preview`);
  await main.getByRole("button", { name: t.approve }).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  const parts = { title: ai[0], story: ai[1], need: ai[2] };
  expect(campaignState(id)).toEqual({ status: "in_review", count: 2, parts });
  const actions = ["campaign.create", "campaign.edit", "campaign.publish"];
  expect(auditEvents(id)).toEqual([1, 2, 2].map((revision, i) => [actions[i], revision, email]));
}
