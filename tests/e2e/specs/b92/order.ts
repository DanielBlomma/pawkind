import type { Page } from "@playwright/test";

/** The section order of B-182 (Daniel, #3527). The snapshot of the artifact starts with the story, and has the map as Chapter 03. */
const chapters = { map: "CHAPTER 01 — ON LOCATION", story: "CHAPTER 02 — NOW SHOWING", discover: "CHAPTER 03 — DISCOVER" };

/** In the opened snapshot: moves the map directly before the Milo story, and writes the new chapter numbers. */
export function decidedOrder(page: Page) {
  return page.evaluate((chapters) => {
    document.querySelector("#story")!.before(document.querySelector("#map")!);
    for (const [id, text] of Object.entries(chapters)) {
      const label = document.querySelector(`#${id} p`)!;
      if (!label.textContent.startsWith("CHAPTER")) throw new Error(`No chapter label in #${id}`);
      label.textContent = text;
    }
  }, chapters);
}
