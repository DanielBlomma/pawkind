import { expect } from "@playwright/test";

import type { tab } from "./tab";

/** Checks that the place of each control on the page follows the focus order. */
export function expectVisualOrder(reached: Awaited<ReturnType<typeof tab>>[]) {
  // The visual order is the focus order: each control is in a later row, or to the right in the same row.
  // The skip link is over the header while it has the focus, so the check starts at the brand link.
  for (let i = 2; i < reached.length; i++) {
    const before = reached[i - 1].rect;
    const now = reached[i].rect;
    const sameRow = now.top < before.bottom && now.bottom > before.top;
    expect(sameRow ? now.left >= before.right - 1 : now.top >= before.bottom - 1, `${reached[i - 1].name} → ${reached[i].name}`).toBe(true);
  }
}

/** Checks that each control has a visible outline of 3:1 contrast or more, and is in the window. */
export function expectFocus(reached: Awaited<ReturnType<typeof tab>>[]) {
  for (const control of reached) {
    expect(control, control.name).toMatchObject({ outline: true, inView: true });
    expect(control.contrast, `${control.name}: outline contrast`).toBeGreaterThanOrEqual(3);
  }
}
