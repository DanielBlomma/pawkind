import { expect, type Locator } from "@playwright/test";

/** What a shelter types: with a comma, an apostrophe and a word that is not in the facts. */
export const words = {
  en: { title: "Luna sees again", story: "Luna came to us in the rain, and she's shy.", need: "The surgery and the drops." },
  ms: { title: "Luna melihat semula", story: "Luna datang ketika hujan, dan dia pemalu.", need: "Pembedahan dan ubat titis." },
};
export const parts = ["title", "story", "need"] as const;

/** Clears a field, then types the text key by key. */
export async function retype(field: Locator, text: string) {
  await field.fill("");
  await field.pressSequentially(text, { delay: 15 });
  await expect(field).toHaveValue(text);
}
