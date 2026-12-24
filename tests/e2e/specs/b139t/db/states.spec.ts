import { expect } from "@playwright/test";

import { holdJobs, release } from "../../b28t/hold";
import { noSeriousIssue } from "../axeThemes";
import { kitOf, linkTo, postsOf, texts } from "../kit";
import { readPosts } from "../read";
import { warm } from "../warm";
import { test } from "./fixture";
import { openExpired, reopenExpired } from "./expired";
import { deadline, runStub } from "./job";
import { luna } from "./member";
import { published } from "./publish";

const ms = texts.ms.ShareKit;

// B-139 states (tester), a member: the wait, the error with Try again after the deadline (also after a new normal read,
// which keeps the job expired), no serious axe issue in the error state (K6), and Try again gives a new deadline.
test("states: the wait, the error with Try again, then the posts", async ({ page, shelter, baseURL, moderator }) => {
  test.setTimeout(240_000);
  const id = await published(page, moderator);
  const kind = holdJobs(shelter.email);
  const kit = kitOf(page, `own-campaign-${id}`);
  const state = kit.locator(".share-kit-state");
  try {
    const row = await openExpired(page, kit, id);
    await noSeriousIssue(page, kit, state, texts.en.ShareKit.error);
    await reopenExpired(page, kit);
    expect(deadline(id)).toEqual([[row, "queued", true]]);
    await noSeriousIssue(page, kit, state, ms.error);
    await kit.getByRole("button", { name: ms.tryAgain }).click();
    await expect(state).toHaveText(ms.wait);
    await expect.poll(() => deadline(id), { timeout: 15_000 }).toEqual([[row, "queued", false]]);
    runStub(kind, "valid");
    await expect(postsOf(kit)).toHaveCount(6, { timeout: 25_000 });
  } finally {
    release(kind);
  }
  await expect(state).toHaveText("");
  await expect(kit.getByRole("button", { name: ms.tryAgain })).toHaveCount(0);
  const want = warm(luna, linkTo(baseURL, id));
  expect((await readPosts(kit)).map((post) => post.text)).toEqual([...want.ms, ...want.en]);
});
