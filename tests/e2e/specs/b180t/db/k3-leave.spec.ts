import { expect } from "@playwright/test";

import { expectSaved } from "../../b180/saved";
import { editor } from "../../b180/editor";
import { test } from "../../b180/db/member";
import { holdSaves } from "../saves";
import { retype, words } from "../words";
import { expectStored, openApi } from "./draft";

test.describe.configure({ timeout: 90_000 });

test("K3 a reload just after the last key keeps the text, and the API gets it", async ({ page, member }) => {
  const { field, id } = await openApi(page, "en", member);
  await retype(field("story"), words.en.story);
  await page.reload();
  await expect(field("story")).toHaveValue(words.en.story);
  await expectSaved(page, "en");
  await expectStored(id, words.en.story);
});

for (const slow of [false, true]) {
  test(`K3 the language link ${slow ? "during a slow save" : "just after the last key"} keeps the text`, async ({ page, member }) => {
    const { t, field, id } = await openApi(page, "en", member);
    const saves = await holdSaves(page);
    await retype(field("story"), words.en.story);
    if (slow) await saves.arrived(1);
    await page.getByRole("banner").getByRole("link", { name: t.Languages.ms }).click();
    await expect(page).toHaveURL(/\/ms\/shelters\/drafts\//);
    await expect(editor(page, "ms").field("story")).toHaveValue(words.en.story);
    await saves.free();
    await expectStored(id, words.en.story);
  });
}
