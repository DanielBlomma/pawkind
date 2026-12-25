import { dropShelter } from "../../b139t/db/drop";
import type { Loc } from "../../b19/login";
import { approvedShelter } from "../../b22/steps";
import { newShelter } from "../../b62/signup";
import { test as base } from "../../consoleErrors";

type Member = { email: string; open: (locale: Loc) => Promise<unknown> };

/**
 * member: a new shelter of the test. open signs it up and approves it, and shows its dashboard. The end of the test removes
 * the shelter with its drafts, also when open fails.
 */
export const test = base.extend<{ member: Member }>({
  member: async ({ page }, use) => {
    const shelter = newShelter();
    try {
      await use({ email: shelter.email, open: (locale) => approvedShelter(page, locale, shelter) });
    } finally {
      dropShelter(shelter.email);
    }
  },
});
