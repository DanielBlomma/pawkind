import type { Page } from "@playwright/test";

import { main, texts, type Loc } from "./b14t";

/** The labels of the form controls in main, sorted. */
export const controls = (page: Page) =>
  main(page)
    .locator("input, textarea, select, [contenteditable]")
    .evaluateAll((els) => els.map((el) => ((el as HTMLInputElement).labels?.[0]?.innerText ?? el.outerHTML).trim()).sort());

export function expected(locale: Loc) {
  const n = texts[locale].NewCampaign;
  const facts = [n.animalNameLabel, n.species.cat, n.species.dog, n.ageLabel, n.careNeedLabel, n.targetLabel, n.evidenceLabel];
  const u = texts[locale].Update;
  return { dashboard: [], step1: [n.photoLabel], step2: facts.sort(), step3: Object.values(texts[locale].DraftEditor.parts).sort(), write: [u.textLabel, u.photoLabel].sort(), preview: [] };
}
