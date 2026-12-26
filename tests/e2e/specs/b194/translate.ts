import { expect } from "@playwright/test";

import { setTranslation, translationJob } from "../b66/db";

/** The translation job of a sent campaign ends without a translation, because the worker of the run has no model key. */
export const translationEnds = (id: string) =>
  expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", "unavailable"]]);

/** The campaign gets a Malay translation, as the worker saves it. It gives the Malay title. */
export function translate({ id, animal }: { id: string; animal: { name: string } }) {
  const name = `Bantu ${animal.name}`;
  setTranslation(id, "ms", { name, purpose: "Pembedahan mata.", story: "Seekor kucing." });
  return name;
}
