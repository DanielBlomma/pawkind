import { expect } from "@playwright/test";

import { logIn, texts } from "../../b19/login";
import { cardOf } from "../../b22/editor";
import { saveStatus } from "../../b180/saved";
import { test } from "../../b180/db/member";
import { words } from "../words";
import { expectStored, openApi } from "./draft";

test("K3 the session ends while the shelter types: the text comes back after the login", async ({ page, member }) => {
  test.setTimeout(90_000);
  const { t, field, id, account } = await openApi(page, "en", member);
  await page.context().clearCookies();
  await field("story").fill(words.en.story);
  await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.failed);
  await logIn(page, account);
  await cardOf(page, "Luna").getByRole("link", { name: texts.en.DraftEditor.editLink }).click();
  await expect(field("story")).toHaveValue(words.en.story);
  await expectStored(id, words.en.story);
});
