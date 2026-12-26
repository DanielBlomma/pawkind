import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { saveText } from "../b22/editor";
import { sendButton } from "../b22/send";
import { stored } from "./db";
import { editorId, previewStory } from "./editor";
import { loggedInMember, makeCampaign } from "./flow";

const t = texts.en.DraftEditor;

/** B-22 with #2366: the editor keeps a story of 1,001 typed characters at 1,000, and the API never has more. */
test("a story of 1,001 characters: the editor keeps 1,000 and the API saves 1,000", async ({ page }) => {
  const main = page.getByRole("main");
  await loggedInMember(page);
  await makeCampaign(page);
  const id = await editorId(page);
  const typed = "Kiki ".padEnd(1001, "y");
  await main.getByLabel(t.parts.story).fill(typed);
  await expect(main.getByLabel(t.parts.story)).toHaveValue(typed.slice(0, 1000));
  await expect(main.getByRole("article")).toContainText(typed.slice(0, 1000));
  await saveText(page);
  const story = stored(id).revisions.at(-1)?.[1].parts.story;
  expect(story).toBe(typed.slice(0, 1000));
});

test("a story of 1,001 characters past the maxlength: the page refuses it, and the API saves nothing", async ({ page }) => {
  const main = page.getByRole("main");
  await loggedInMember(page);
  await makeCampaign(page);
  const id = await editorId(page);
  const story = main.getByLabel(t.parts.story);
  // The script sets the value past the maxLength, as an old browser or a tool can.
  await story.evaluate((element: HTMLTextAreaElement) => element.removeAttribute("maxlength"));
  await previewStory(page, "z".repeat(1001));
  await (await sendButton(page)).click();
  await expect(main.getByText(t.errors.tooLong.story.replace("{max, number}", "1,000")).first()).toBeVisible();
  await expect(story).toHaveValue("z".repeat(1001));
  expect(stored(id).revisions.map(([number]) => number)).toEqual([1]);
});
