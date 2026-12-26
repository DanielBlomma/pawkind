import { expect } from "@playwright/test";

import { sendButton } from "../../b22/send";
import { stored } from "../../b22t/db";
import { expectSaved, saveStatus } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { holdSaves } from "../saves";
import { expectStored, lastParts, openApi, storiesOf } from "./draft";

test.describe.configure({ timeout: 90_000 });

test("K3 the shelter returns to the first text during a slow save: the API keeps the first text", async ({ page, member }) => {
  const { t, field, id } = await openApi(page, "ms", member);
  const [template] = storiesOf(id);
  const saves = await holdSaves(page);
  await field("story").fill("Salah.");
  await saves.arrived(1);
  await field("story").fill(template);
  await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.saving);
  await saves.free();
  await expectSaved(page, "ms");
  await expectStored(id, template);
  await page.reload();
  await expect(field("story")).toHaveValue(template);
});

test("K3 Send during a slow save and just after the last key sends the newest text", async ({ page, member }) => {
  const { field, id } = await openApi(page, "en", member);
  const send = await sendButton(page);
  const saves = await holdSaves(page);
  await field("story").fill("Luna one.");
  await saves.arrived(1);
  await field("story").fill("Luna two.");
  await send.click();
  await saves.free();
  await expect(page).toHaveURL("/en/shelters", { timeout: 15_000 });
  expect([stored(id).status, lastParts(id).story]).toEqual(["in_review", "Luna two."]);
});
