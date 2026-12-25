import { expect, type Page } from "@playwright/test";

import { locales, texts } from "../../../b19/login";

/** The intro of the campaign preview: the first paragraph of the draft editor. */
export const intro = (page: Page) => page.getByRole("main").locator(".draft-editor > p").first();

/** No text on the page tells the shelter that it waits for review, in en or in ms. */
export async function expectNoWaiting(page: Page) {
  const body = page.locator("body");
  for (const loc of locales) {
    const { Shelter: s, DraftEditor: d } = texts[loc];
    for (const text of [s.waiting, s.waitingText, d.previewIntroWaiting, d.publishAfterApproval]) {
      await expect.soft(body).not.toContainText(text);
    }
  }
}

/** The page has no Approve and publish button and no Send to the moderator button (B-66), in en or in ms. */
export async function expectNoApprove(page: Page) {
  for (const loc of locales) {
    const { send } = texts[loc].DraftEditor;
    for (const name of [send, texts[loc].Update.publish]) {
      await expect.soft(page.getByRole("button", { name, includeHidden: true })).toHaveCount(0);
    }
  }
}

/** The page has no rejected status, in en or in ms. */
export async function expectNoRejected(page: Page) {
  const body = page.locator("body");
  for (const loc of locales) {
    await expect.soft(body).not.toContainText(texts[loc].Shelter.rejected);
    await expect.soft(body).not.toContainText(texts[loc].Shelter.rejectedText);
  }
}
