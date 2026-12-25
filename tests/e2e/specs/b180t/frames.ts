import { expect, type Page } from "@playwright/test";

type Frame = { part: string; text: string; shown: boolean };

declare global {
  interface Window {
    keyFrames: Frame[];
    samePage?: boolean;
  }
}

/** Runs in the page: two frames after each key, is the text of the field drawn in the preview? */
function record() {
  window.keyFrames = [];
  window.samePage = true;
  function drawn(text: string) {
    const all = [...document.querySelectorAll("main article h2, main article p")];
    const found = all.find((element) => element.textContent === text);
    const box = found?.getBoundingClientRect();
    return !!found && found.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box!.height > 0;
  }
  function read(field: HTMLTextAreaElement) {
    const text = field.value.trim();
    // The preview shows nothing for an empty part.
    window.keyFrames.push({ part: field.id, text, shown: text === "" || drawn(text) });
  }
  async function later({ target }: Event) {
    for (let count = 0; count < 2; count++) await new Promise(requestAnimationFrame);
    read(target as HTMLTextAreaElement);
  }
  document.addEventListener("input", (event) => void later(event));
}

export const recordFrames = (page: Page) => page.evaluate(record);

/** The preview had the text after each of the keys, on the same page: no new page and no reload. */
export async function expectLive(page: Page, url: string, keys: number) {
  await expect.poll(() => page.evaluate(() => window.keyFrames?.length)).toBe(keys);
  const [frames, same] = await page.evaluate(() => [window.keyFrames, window.samePage] as const);
  expect(frames.filter(({ shown }) => !shown)).toEqual([]);
  expect(frames.at(-1)?.text).not.toBe("");
  expect([same, page.url()]).toEqual([true, url]);
}
