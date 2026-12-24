import { expect } from "@playwright/test";

import { type Account, makeMember } from "../../b19/accounts";
import { sql } from "../../b28/db";
import { review, waitingIdOf } from "../../b62t/review";
import { newShelter, signUpWith, type NewShelter } from "../../b62/signup";
import { test as base } from "../../consoleErrors";
import { dropShelter } from "./drop";

/**
 * Each test starts with a new approved shelter that writes in ms, logged in (auto), and one new moderator for each
 * approval. The email is made first, so the rows of the sign-up, the approval and the test are deleted after the test,
 * also after a failure in the setup. Then the moderator is deleted (the database deletes its sessions).
 */
export const test = base.extend<{ shelter: NewShelter; moderator: Account }>({
  moderator: async ({}, use) => {
    const moderator = makeMember(null);
    try {
      await use(moderator);
    } finally {
      sql("DELETE FROM moderators WHERE email = :email", { email: moderator.email });
    }
  },
  shelter: [
    async ({ page, moderator }, use) => {
      const shelter = newShelter();
      try {
        await signUpWith(page, shelter, "ms");
        await expect(page).toHaveURL("/ms/shelters");
        review("approve", "--shelter", waitingIdOf(shelter.email), "--moderator", moderator.email);
        await page.reload();
        await use(shelter);
      } finally {
        dropShelter(shelter.email);
      }
    },
    { auto: true },
  ],
});
