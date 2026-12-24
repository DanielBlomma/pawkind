import { expect, type Locator } from "@playwright/test";

/** B-124: the browser spell check is on, in the language of the text (attribute and DOM property). */
export async function expectSpell(field: Locator, lang: "en" | "ms") {
  await expect(field).toHaveAttribute("spellcheck", "true");
  await expect(field).toHaveAttribute("lang", lang);
  expect(await field.evaluate((element) => (element as HTMLElement).spellcheck)).toBe(true);
}

/** A name or an amount stays as before: no spellcheck and no lang attribute. */
export async function expectNoSpell(field: Locator) {
  const found = await field.evaluate((element) => [element.getAttribute("spellcheck"), element.getAttribute("lang")]);
  expect(found).toEqual([null, null]);
}
