import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectButtonLook, noSideScroll } from "./look";
import { cards, pushWithKeys } from "./steps";

/** The Draft card of Luna: Status Draft, and "Edit draft" looks like a button. It stays after a reload. */
export async function expectDraftCard(page: Page, locale: Loc, heading: string) {
  const t = texts[locale];
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(cards(page, heading)).toHaveCount(1);
    await expect(cards(page, heading)).toContainText(t.Shelter.status.draft);
    await expectButtonLook(cards(page, heading).getByRole("link", { name: t.DraftEditor.editLink }));
    await noSideScroll(page);
  }
}

/** Keys on Edit draft, Preview, a reload, a new title, Preview again, then keys on "Approve and publish". */
export async function publishWithKeys(page: Page, locale: Loc, heading: string, title: string) {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await pushWithKeys(page, cards(page, heading).getByRole("link", { name: t.editLink }));
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.editTitle);
  await expect(main.getByLabel(t.parts.title)).toBeEnabled();
  await main.getByRole("button", { name: t.preview }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
  await page.reload();
  await expect(main.getByLabel(t.parts.title)).toBeEnabled();
  await main.getByLabel(t.parts.title).fill(title);
  await main.getByRole("button", { name: t.preview }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
  const approve = main.getByRole("button", { name: t.approve });
  await noSideScroll(page);
  await pushWithKeys(page, approve);
  await expect(main.getByRole("heading", { level: 1 })).not.toHaveText(t.previewTitle);
}
