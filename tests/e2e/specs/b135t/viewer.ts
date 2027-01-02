import { expect, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";

/** The time to see the result of a step, in ms. */
export const look = 1000;
const mouseMoves = 25;
const keyDelay = 80;

/** Scrolls until the element is near the top, or in the middle when it is tall. Waits until the page stops. */
export async function show(target: Locator) {
  await target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const space = Math.min(120, Math.max(0, (window.innerHeight - box.height) / 2));
    window.scrollTo({ top: box.top + window.scrollY - space, behavior: "smooth" });
  });
  let last = -1;
  const moved = async () => {
    const before = last;
    last = await target.evaluate(() => window.scrollY);
    return last - before;
  };
  await expect.poll(moved, { intervals: [100] }).toBe(0);
}

/** The viewer sees all of the element in the picture now. */
export async function seen(target: Locator) {
  await expectSeen(target);
  await expect(target).toBeInViewport({ ratio: 0.99 });
}

async function point(page: Page, target: Locator) {
  await expect(target).toBeEnabled();
  const outside = await target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return box.top < 0 || box.bottom > window.innerHeight;
  });
  if (outside) await show(target);
  const box = (await target.boundingBox())!;
  for (let move = 1; move <= mouseMoves; move += 1) {
    await page.mouse.move(box.x + box.width / 2, box.y + (box.height / 2) * (move / mouseMoves));
    await page.waitForTimeout(20);
  }
}

/** Moves the mouse to the element in half a second, and pushes it. */
export async function push(page: Page, target: Locator) {
  await point(page, target);
  await target.click();
}

/** Types the text key by key. */
export async function type(page: Page, target: Locator, text: string) {
  await push(page, target);
  await target.pressSequentially(text, { delay: keyDelay });
}
