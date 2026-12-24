import { expect, type Locator } from "@playwright/test";

/** Text with real words, so the spell check has work. */
const words = (length: number, tag: string) => `${tag} Luna sihat dan gembira. `.repeat(100).slice(0, length);

/**
 * Selects the text of the field and types max + 1 characters, as a paste of the user (keyboard insertText).
 * The field keeps the first max characters. Gives the kept text.
 */
export async function typeOver(field: Locator, max: number, tag = "") {
  const text = words(max + 1, tag);
  await field.click();
  await field.press("ControlOrMeta+a");
  await field.page().keyboard.insertText(text);
  await expect(field).toHaveValue(text.slice(0, max));
  return text.slice(0, max);
}
