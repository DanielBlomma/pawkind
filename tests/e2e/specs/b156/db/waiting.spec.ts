import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { editorId } from "../../b22t/editor";
import { approve, waitingIdOf } from "../../b62t/review";
import { signUpWith } from "../../b62/signup";
import { leaveSaved } from "../../b180/saved";
import { consoleErrors } from "../../consoleErrors";
import { apiFile, pdf, sentWithFile } from "../api";
import { evidenceOf, expectSaved, toStep2 } from "../steps";
import { test } from "./member";

test("a shelter that waits sends no file; after the approval, the draft page asks for it and saves it", async ({ page, shelter }) => {
  const [errors, sent] = [consoleErrors(page), sentWithFile(page)];
  const { t, main, field, words } = evidenceOf(page, "en");
  await signUpWith(page, shelter);
  await toStep2(page, "en", pdf);
  await expect(field).toHaveAccessibleDescription(new RegExp(t.NewCampaign.evidenceHint));
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await leaveSaved(page, "en");
  await expect(page).toHaveURL("/en/shelters");
  expect(sent).toEqual([]);

  approve(waitingIdOf(shelter.email), shelter.moderator);
  await page.reload();
  await main.getByRole("link", { name: t.DraftEditor.editLink }).click();
  await expect(field).toHaveAccessibleDescription(`${words.missing} ${t.NewCampaign.evidenceHintOwn}`);
  await proof(page, "k1-tab-draft");
  await field.setInputFiles(pdf);
  await expectSaved(page, "en");
  await expect(page).toHaveURL(/\/drafts\/luna-/);
  expect((await apiFile(page, await editorId(page))).bytes.equals(pdf.buffer)).toBe(true);
  await page.reload();
  await expectSaved(page, "en");
  expect(errors()).toEqual([]);
});
