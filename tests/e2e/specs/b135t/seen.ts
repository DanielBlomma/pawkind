import { expect, type Locator } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";

/** The viewer sees all of the element in the picture now, or after a move when move is true. No field is for a card. */
export async function seen(target: Locator, move = false) {
  await expect(target.page().locator('input[autocomplete^="cc-"]')).toHaveCount(0);
  if (move) await target.scrollIntoViewIfNeeded();
  await expectSeen(target);
  await expect(target).toBeInViewport({ ratio: 0.99 });
}
