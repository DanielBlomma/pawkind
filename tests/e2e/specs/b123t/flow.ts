import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectButtonLook, noSideScroll } from "./look";
import { shot } from "./shot";
import { cards, pushWithKeys } from "./steps";
import { publishButton } from "../b22/send";

/** The Draft card: Status Draft; "Edit draft" looks like a button, also on reload. */
export async function expectDraftCard(page: Page, locale: Loc, heading: string, k: string) {
  const t = texts[locale];
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(cards(page, heading)).toHaveCount(1);
    await expect(cards(page, heading)).toContainText(t.Shelter.status.draft);
    await expectButtonLook(cards(page, heading).getByRole("link", { name: t.DraftEditor.editLink }));
    await noSideScroll(page);
  }
  await shot(page, cards(page, heading), k, locale, "draft");
}

/** Keys on Edit draft, Preview, reload, a title, Preview, the last button. */
export async function publishWithKeys(page: Page, locale: Loc, heading: string, title: string, k: string) {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  const h1 = main.getByRole("heading", { level: 1 });
  await pushWithKeys(page, cards(page, heading).getByRole("link", { name: t.editLink }));
  await expect(h1).toHaveText(t.editTitle);
  await expect(main.getByLabel(t.parts.title)).toBeEnabled();
  await main.getByRole("button", { name: t.preview }).click();
  await expect(h1).toHaveText(t.previewTitle);
  await page.reload();
  await expect(main.getByLabel(t.parts.title)).toBeEnabled();
  await main.getByLabel(t.parts.title).fill(title);
  await main.getByRole("button", { name: t.preview }).click();
  await expect(h1).toHaveText(t.previewTitle);
  const approve = await publishButton(page, locale);
  await noSideScroll(page);
  await shot(page, approve, k, locale, "preview");
  await pushWithKeys(page, approve);
  await expect(h1).not.toHaveText(t.previewTitle);
}
