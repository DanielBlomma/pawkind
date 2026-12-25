import { expect } from "@playwright/test";

import { sendButton } from "../../b22/send";
import { stored } from "../../b22t/db";
import { expectSaved, saveStatus } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { slowSaves } from "./failing";
import { expectStored, lastParts, openApi, storiesOf } from "./draft";

/** K3: the API keeps the text only after the web app stops its wait (5 s). The newest text still goes last, and Send works. */
test("K3 the answer of a save comes too late, then the shelter types on, reloads and sends", async ({ page, member }) => {
  test.setTimeout(120_000);
  const { t, field, id } = await openApi(page, "en", member);
  const [template] = storiesOf(id);
  const end = slowSaves(id, 7);
  try {
    await field("story").fill("Luna one.");
    await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.failed, { timeout: 15_000 });
    await expectStored(id, "Luna one.");
  } finally {
    end();
  }
  await field("story").press("End");
  await field("story").pressSequentially(" Luna two.");
  await expectSaved(page, "en");
  expect(storiesOf(id)).toEqual([template, "Luna one.", "Luna one. Luna two."]);
  await page.reload();
  await expect(field("story")).toHaveValue("Luna one. Luna two.");
  await (await sendButton(page)).click();
  await expect(page).toHaveURL("/en/shelters");
  expect([stored(id).status, lastParts(id).story]).toEqual(["in_review", "Luna one. Luna two."]);
});
