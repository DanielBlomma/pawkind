import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { call, campaignPath, cookieOf, placedShelterOf } from "./api";
import { stored } from "./db";
import { editorId, previewStory } from "./editor";
import { loggedInMember, makeCampaign } from "./flow";

/** B-22 criterion 3 and an edit in review, with the session cookie of the member, to the running API. */
test("a publish without the approved newest revision is refused, and nothing changes", async ({ page, context }) => {
  await loggedInMember(page);
  await makeCampaign(page);
  const id = await editorId(page);
  await previewStory(page, "Kiki needs help to walk.");
  await expect(page.getByRole("main").getByRole("article")).toContainText("Kiki needs help to walk.");
  const cookie = await cookieOf(context);
  const publish = campaignPath(await placedShelterOf(cookie), id, "/publish");
  const before = stored(id);
  expect([before.status, before.revisions.length]).toEqual(["draft", 2]);

  for (const body of [{}, { revision: null }, { revision: 0 }]) {
    expect((await call(cookie, publish, body)).status, JSON.stringify(body)).toBe(422);
  }
  for (const revision of [1, 3]) {
    const answer = await call(cookie, publish, { revision });
    expect(answer).toEqual({ status: 409, body: { detail: "Not the newest revision" } });
  }
  expect(stored(id)).toEqual(before);

  expect((await call(cookie, publish, { revision: 2 })).body.status).toBe("in_review");
  const inReview = stored(id);
  const edit = await call(cookie, publish.replace("/publish", "/revisions"), { parts: { title: "a", story: "b", need: "c" } });
  expect(edit).toEqual({ status: 409, body: { detail: "Only a draft can be edited" } });
  const again = await call(cookie, publish, { revision: 2 });
  expect(again).toEqual({ status: 409, body: { detail: "Only a draft can be published" } });
  expect(stored(id)).toEqual(inReview);
  expect(inReview.status).toBe("in_review");
});
