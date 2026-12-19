import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { call, campaignPath, cookieOf, shelterOf } from "./api";
import { stored } from "./db";
import { editorId } from "./editor";
import { loggedInMember, makeCampaign } from "./flow";
import { pictures } from "./picture";

const t = texts.en;
const parts = { title: "X", story: "X", need: "X" };

/** B-22 criterion 4: another shelter cannot see, open or change it. */
test("another shelter: no card, not found, and the API refuses edit and publish", async ({ page, browser }) => {
  await loggedInMember(page);
  await makeCampaign(page);
  const id = await editorId(page);
  const owner = await cookieOf(page.context());
  const shelter = await shelterOf(owner);
  const before = await call(owner, campaignPath(shelter, id));
  const rows = stored(id);

  const other = await (await browser.newContext()).newPage();
  await loggedInMember(other);
  const main = other.getByRole("main");
  await expect(main.getByRole("listitem")).toHaveCount(0);
  await other.goto(page.url());
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.DraftEditor.notFoundTitle);
  await expect(main.getByRole("textbox")).toHaveCount(0);
  await expect(main.getByText(t.OwnCampaign.notFoundText)).toBeVisible();
  await pictures(other, "k4");

  const cookie = await cookieOf(other.context());
  const own = await shelterOf(cookie);
  for (const [path, body] of [
    [campaignPath(shelter, id, "/revisions"), { parts }],
    [campaignPath(shelter, id, "/publish"), { revision: 1 }],
  ] as const) {
    expect(await call(cookie, path, body)).toEqual({ status: 403, body: { detail: "No access to this shelter" } });
    expect(await call(cookie, path.replace(shelter, own), body)).toEqual({ status: 404, body: { detail: "Campaign not found" } });
  }
  expect(await call(owner, campaignPath(shelter, id))).toEqual(before);
  expect(stored(id)).toEqual(rows);
});
