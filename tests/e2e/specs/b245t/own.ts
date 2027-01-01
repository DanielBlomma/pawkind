import { expect, type Page } from "@playwright/test";

import { locales } from "../b12t";
import { editor, toStep3 } from "../b180/editor";
import { openDemo } from "../b180t/draft";

/** The story that the tester types. */
export const own = {
  en: { story: "We found Luna behind a cafe. She's calm now.", need: "The vet, and food" },
  ms: { story: "Kami jumpa Luna di belakang kafe. Dia tenang.", need: "Doktor, dan makanan" },
};
const places = ["step 3", "the draft page"] as const;
const sizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];
/** Each page, language and window. */
export const cases = places.flatMap((place) =>
  locales.flatMap((locale) => sizes.map((size) => ({ place, locale, size, name: `${place} ${locale} ${size.width}` }))),
);
type Case = (typeof cases)[number];

/** Opens the editor of the demo shelter: step 3 of a new campaign, or the page of a saved draft. */
export async function openEditor(page: Page, { place, locale, size }: Case) {
  await page.setViewportSize(size);
  if (place === "the draft page") return openDemo(page, locale);
  await page.goto(`/${locale}/shelters/new`);
  await toStep3(page, locale);
  return editor(page, locale);
}

/** Selects the text of the field and types a new text, key by key. */
export async function retype(page: Page, part: "title" | "story" | "need", text: string) {
  await page.locator(`#nc-${part}`).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(text);
  await expect(page.locator(`#nc-${part}`)).toHaveValue(text);
}

/** After a push: the text is in the story, and the story has the focus and is fully in the window. */
export async function expectInStory(page: Page, text: string) {
  const story = page.locator("#nc-story");
  await expect(story).toHaveValue(text);
  await expect(story).toBeFocused();
  await expect(story).toBeInViewport({ ratio: 1 });
}
