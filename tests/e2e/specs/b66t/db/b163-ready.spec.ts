import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { expectSeen } from "../../b122t/see";
import { shot } from "../../b139t/shots";
import { queueItem } from "../../b26/moderator";
import { fill } from "../../b66/public";
import { test } from "../../b66/restore";
import { moderator } from "../../b83t/queue";
import { sendWithoutStep } from "../send";
import { source, stubDraft, titleOf, translatedTitle } from "../stub";

// plan-b163 K4 (tester): after the merge of PR #38 (Share kit), the queue still shows the B-66 translation when it is
// ready: the original en text next to the ms text, and the type of help. Pictures k4 at 1280 and 390 with BEVIS_DIR.
test("en: the queue item shows the ready ms translation and the type of help", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const t = texts.en;
  const title = titleOf("Stubok", "en");
  const id = await stubDraft(page, "en", title);
  await sendWithoutStep(page, "en", id, null);
  const mod = await moderator(browser, "en");
  const item = queueItem(mod.page, title);
  const block = item.locator(".moderation-translation");
  const names = { language: t.Languages.ms, original: t.Languages.en };
  await expect(block).toContainText(fill(t.Moderation.translation.ready, names));
  for (const [text, lang] of [
    [title, "en"],
    [translatedTitle(title, "en"), "ms"],
    [source.en.story, "en"],
    [source.ms.story, "ms"],
  ]) {
    const part = block.getByText(text, { exact: true });
    await expect(part).toHaveAttribute("lang", lang);
    await expectSeen(part);
  }
  const cause = item.getByLabel(t.Moderation.cause);
  await cause.selectOption("medical");
  await expect(cause).toHaveValue("medical");
  await expectSeen(cause);
  expect(mod.errors()).toEqual([]);
  await shot(mod.page, "k4", block, cause);
});
