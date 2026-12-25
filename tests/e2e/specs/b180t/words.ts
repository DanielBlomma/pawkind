import type { Locator } from "@playwright/test";

import { expect } from "@playwright/test";

import type { editor } from "../b180/editor";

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

/** Types the three parts, one key at a time. Gives the number of changes of the fields. */
export async function typeAll({ field }: ReturnType<typeof editor>, locale: "en" | "ms") {
  for (const part of parts) await retype(field(part), words[locale][part]);
  return parts.reduce((sum, part) => sum + words[locale][part].length + 1, 0);
}
