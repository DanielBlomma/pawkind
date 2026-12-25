import { expect } from "@playwright/test";

import { test } from "../../b180/db/member";
import { recordStatus, expectTold } from "../status";
import { holdSaves } from "../saves";
import { openApi, storiesOf } from "./draft";

test.describe.configure({ timeout: 90_000 });

test("K3 typing goes on during a slow save: Saved comes only for the newest text", async ({ page, member }) => {
  const { t, field, id } = await openApi(page, "en", member);
  const { saving, saved } = t.DraftEditor.saveStatus;
  const [template] = storiesOf(id);
  const saves = await holdSaves(page);
  await recordStatus(page);
  await field("story").fill("Luna one.");
  await saves.arrived(1);
  await field("story").press("End");
  await field("story").pressSequentially(" Luna two.", { delay: 10 });
  await saves.next();
  await saves.arrived(1);
  expect(storiesOf(id)).toEqual([template, "Luna one."]);
  await expectTold(page, [saving]);
  await saves.free();
  await expectTold(page, [saving, saved]);
  expect(storiesOf(id)).toEqual([template, "Luna one.", "Luna one. Luna two."]);
});
