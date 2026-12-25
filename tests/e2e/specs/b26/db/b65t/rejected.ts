import { expect, type Page } from "@playwright/test";

import { locales, texts, type Loc } from "../../../b19/login";
import { introOf } from "../../../b64t/flow";

/** The editor of a rejected shelter: the short intro and the rejected alert, with the reason or no reason line. */
export async function expectRejected(page: Page, locale: Loc, reason: string | null) {
  const { Shelter: s, DraftEditor: d } = texts[locale];
  const main = page.getByRole("main");
  const alert = main.getByRole("alert");
  await expect.soft(main.getByRole("heading", { level: 1 })).toHaveText(d.editTitle);
  await expect.soft(introOf(page)).toHaveText(d.previewIntroOnly);
  await expect.soft(alert).toHaveCount(1);
  await expect.soft(alert.getByText(s.rejected, { exact: true })).toBeVisible();
  await expect.soft(alert.getByText(s.rejectedText, { exact: true })).toBeVisible();
  const line = alert.locator(".moderation-text");
  const full = reason && s.rejectedReason.replace("{reason}", reason);
  if (full) await expect.soft(alert.getByText(full, { exact: true })).toBeVisible();
  else await expect.soft(line).toHaveCount(0);
  for (const loc of reason ? [] : locales) {
    await expect.soft(alert).not.toContainText(texts[loc].Shelter.rejectedReason.replace("{reason}", "").trim());
  }
  for (const text of await alert.locator("p").allTextContents()) expect.soft(text.trim()).not.toBe("");
}
