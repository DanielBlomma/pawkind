import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

// The no-break space of formatMoney ("RM 50").
export const rm = (amount: string) => `RM\u00a0${amount}`;

/** The flow asks for no account and no card: no password, e-mail or card field, and no checkbox (no recurring option). */
export async function expectNoAccountOrCardField(page: Page) {
  await expect(page.locator('input[type="password"], input[type="email"], [autocomplete^="cc-"], input[type="checkbox"]')).toHaveCount(0);
}
