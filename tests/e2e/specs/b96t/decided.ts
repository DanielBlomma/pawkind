import type { Page } from "@playwright/test";

/**
 * The texts of How it works where the app differs from the artifact on purpose: the true step texts (#2827, a
 * campaign does not close at its target). Since the map of B-75 the chapter number is the same. Agreed with the buddy.
 */
export const howTexts = [
  "Chapter 04 — How it works",
  "The shelter tells what one animal needs and what it costs.",
  "Pick an amount. Every gift moves the bar.",
  "The shelter posts updates as the money is used.",
];

/** Puts the agreed texts into the artifact copy only. The artifact writes the chapter label in capitals. */
export async function decidedArtifact(page: Page) {
  await page.locator("#how p").evaluateAll((list, texts) => {
    for (const [i, p] of list.entries()) p.textContent = i === 0 ? texts[0].toUpperCase() : texts[i];
  }, howTexts);
}
