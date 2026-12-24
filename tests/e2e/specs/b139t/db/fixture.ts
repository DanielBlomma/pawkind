import { expect } from "@playwright/test";

import { approve, waitingIdOf } from "../../b62t/review";
import { newShelter, signUpWith, type NewShelter } from "../../b62/signup";
import { test as base } from "../../consoleErrors";
import { dropShelter } from "./drop";

/**
 * Each test starts with a new approved shelter that writes in ms, logged in (auto). The email is made first, so the
 * rows of the sign-up, the approval and the test are deleted after the test, also after a failure in the setup.
 */
export const test = base.extend<{ shelter: NewShelter }>({
  shelter: [
    async ({ page }, use) => {
      const shelter = newShelter();
      try {
        await signUpWith(page, shelter, "ms");
        await expect(page).toHaveURL("/ms/shelters");
        approve(waitingIdOf(shelter.email));
        await page.reload();
        await use(shelter);
      } finally {
        dropShelter(shelter.email);
      }
    },
    { auto: true },
  ],
});
