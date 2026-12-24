import { approvedShelter } from "../../b22/steps";
import type { NewShelter } from "../../b62/signup";
import { test as base } from "../../consoleErrors";
import { dropShelter } from "./drop";

/**
 * Each test starts with a new approved shelter that writes in ms, logged in (auto). After the test, also a failed one,
 * its rows are deleted.
 */
export const test = base.extend<{ shelter: NewShelter }>({
  shelter: [
    async ({ page }, use) => {
      const shelter = await approvedShelter(page, "ms");
      try {
        await use(shelter);
      } finally {
        dropShelter(shelter.email);
      }
    },
    { auto: true },
  ],
});
