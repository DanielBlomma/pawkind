import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../../../b19/login";
import { intro } from "./checks";

/** The preview of a rejected shelter: the short intro and the rejected alert, with the reason or no reason line. */
export async function expectRejected(page: Page, locale: Loc, reason: string | null) {
  const { Shelter: s, DraftEditor: d } = texts[locale];
  const main = page.getByRole("main");
  const alert = main.getByRole("alert");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(d.previewTitle);
  await expect(intro(page)).toHaveText(d.previewIntroOnly);
  await expect(alert).toHaveCount(1);
  await expect(alert).toContainText(s.rejected);
  await expect(alert.getByText(s.rejectedText, { exact: true })).toBeVisible();
  const line = alert.locator(".moderation-text");
  const label = s.rejectedReason.replace("{reason}", "").trim();
  if (reason) await expect(line).toHaveText(s.rejectedReason.replace("{reason}", reason));
  else await expect(line).toHaveCount(0);
  if (!reason) await expect(alert).not.toContainText(label);
  for (const text of await alert.locator("p").allTextContents()) expect(text.trim()).not.toBe("");
}
