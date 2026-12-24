import { expect, type Page } from "@playwright/test";

import { contrastRatio } from "../../../../packages/design-system/src/index";
import type { focusOf } from "../theme/focus";
import { hex } from "../theme/themeSteps";

type Focus = NonNullable<Awaited<ReturnType<typeof focusOf>>>;

/**
 * The maximum of Tab presses on the page: one for each control that can get the focus, and one to the body (B-168).
 * The Discover shelter list has one button for each approved shelter, so a fixed number fails when the data grows.
 */
export const tabLimit = async (page: Page) =>
  (await page.locator("a[href], button, input, select, textarea, summary, [tabindex]").count()) + 1;

/** The focus outline is not none, 2 CSS px or more, and 3:1 or more on the background behind it. */
export function expectOutline(focus: Focus) {
  expect.soft(focus.style, focus.name).not.toBe("none");
  expect.soft(focus.width, focus.name).toBeGreaterThanOrEqual(2);
  expect.soft(contrastRatio(hex(focus.colour), hex(focus.background)), focus.name).toBeGreaterThanOrEqual(3);
}
