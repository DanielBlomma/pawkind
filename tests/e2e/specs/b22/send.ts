import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/**
 * The preview of a campaign of the API: the place when the shelter has none yet (B-66), then the button "Send to the
 * moderator" to push. Sabah has no dot on the Discover map (B-75), so the chromium specs do not change the map.
 */
export async function sendButton(page: Page, locale: Loc = "en") {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  const send = main.getByRole("button", { name: t.send });
  await expect(send).toBeVisible();
  const place = main.getByLabel(t.placeLabel);
  if (await place.count()) await place.selectOption("sabah");
  return send;
}

/** The last button of a preview: "Send to the moderator" of an own campaign, else "Approve and publish" (demo). */
export async function publishButton(page: Page, locale: Loc = "en") {
  if (page.url().includes("dashboard=own")) return sendButton(page, locale);
  return page.getByRole("main").getByRole("button", { name: texts[locale].DraftEditor.approve });
}
