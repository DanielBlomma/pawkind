import { expect, type Page } from "@playwright/test";

import { expectNoSpell, expectSpell } from "../b124t/spell";
import type { Loc } from "../b75/shelter";
import { controls } from "./controls";
import type { Card } from "./texts";

/** Each edit field has its saved text and the spell check in the language of the text. A name has no spell check. */
export async function expectFields(page: Page, locale: Loc, head: { about: string; lang: Loc }, cards: (Card & { lang: Loc })[]) {
  const edit = controls(page, locale);
  await expect(edit.about).toHaveValue(head.about);
  await expectSpell(edit.about, head.lang);
  await expect(edit.names).toHaveCount(cards.length);
  for (const [i, { name, role, text = "", lang }] of cards.entries()) {
    await expect(edit.names.nth(i)).toHaveValue(name);
    await expectNoSpell(edit.names.nth(i));
    await expect(edit.roles.nth(i)).toHaveValue(role);
    await expectSpell(edit.roles.nth(i), lang);
    await expect(edit.texts.nth(i)).toHaveValue(text);
    await expectSpell(edit.texts.nth(i), lang);
  }
}
