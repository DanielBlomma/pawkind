import { expect } from "@playwright/test";

import { approvedShelter } from "../../b22/steps";
import { pdf } from "../api";
import { evidenceOf, expectSaved, makeDraft, toStep2 } from "../steps";
import { test } from "./member";

/** B-156: the router keeps the first answer of the page, and the draft page asks the API again. */
test("Back of the browser shows the saved file, not the first answer of the page", async ({ page, shelter }) => {
  await approvedShelter(page, "en", shelter);
  await toStep2(page, "en", pdf);
  await makeDraft(page, "en");
  await expectSaved(page, "en");
  const { main, t } = evidenceOf(page, "en");
  await main.getByRole("link", { name: t.DraftEditor.backToDashboard }).click();
  await expect(page).toHaveURL("/en/shelters");
  await page.goBack();
  await expectSaved(page, "en");
});
