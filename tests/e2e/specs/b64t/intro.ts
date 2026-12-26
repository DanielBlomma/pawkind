import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { introOf } from "./flow";

/** The intro of the campaign preview before the change (8ef4ff7), as literal text. */
export const oldIntro = {
  en: "This is how the campaign page shows your text. Check it. Then approve and publish it.",
  ms: "Beginilah halaman kempen menunjukkan teks anda. Semaknya. Kemudian luluskan dan terbitkannya.",
};
/** The words that tell the shelter to approve and publish, as literal text. */
const publishWords = { en: /approve and publish/i, ms: /luluskan dan terbitkan/i };

/** The intro agrees with the status: the waiting text and the status box, or the short text and Send (B-181). */
export async function expectIntro(page: Page, locale: Loc, waiting: boolean) {
  const t = texts[locale];
  const main = page.getByRole("main");
  const intro = introOf(page);
  const status = main.getByRole("status").filter({ hasText: t.Shelter.waiting });
  const approve = main.getByRole("button", { name: t.DraftEditor.send });
  await expect(intro).toBeVisible();
  await expect(intro).toHaveText(waiting ? t.DraftEditor.previewIntroWaiting : t.DraftEditor.previewIntroOnly);
  if (waiting) {
    await expect(intro).not.toHaveText(publishWords[locale]);
    await expect(main.getByText(oldIntro[locale])).toHaveCount(0);
    await expect(status).toContainText(t.Shelter.waitingText);
    await expect(approve).toHaveCount(0);
  } else {
    await expect(status).toHaveCount(0);
    await expect(approve).toBeVisible();
  }
}
