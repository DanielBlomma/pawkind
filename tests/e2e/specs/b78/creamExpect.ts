import { expect } from "@playwright/test";

import type { discoverLook } from "./creamDiscover";
import type { pageLook } from "./creamPage";

type Discover = ReturnType<typeof discoverLook>;

/**
 * The page has the surface, the cards, the pills and the field borders of the Discover cream list (B-78 T3). Each
 * button has the look of its kind, and the page shows one button or more of the kind in buttons.
 */
export function expectCreamLook(look: ReturnType<typeof pageLook>, discover: Discover, buttons?: "primary" | "secondary") {
  expect(look.surface).toBe(discover.surface);
  expect(look.fullWidth).toBe(true);
  expect(look.cards.length).toBeGreaterThan(0);
  for (const card of look.cards) expect(card).toEqual(discover.card);
  const { background, color } = discover.primary;
  const filled = { ...discover.button, background, color, borderColour: background };
  const outline = { ...discover.button, background: "rgba(0, 0, 0, 0)", color: discover.outline.color, borderColour: discover.outline.border };
  if (buttons) expect(look[buttons].length).toBeGreaterThan(0);
  for (const button of look.primary) expect(button).toEqual(filled);
  for (const button of look.secondary) expect(button).toEqual(outline);
  for (const field of look.fields) expect(field).toEqual(discover.field);
}
