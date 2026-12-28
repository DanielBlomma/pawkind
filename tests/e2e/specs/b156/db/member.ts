import { test as base } from "@playwright/test";

import { makeMember, removeModerator, type Account } from "../../b19/accounts";
import { dropShelter } from "../../b139t/db/drop";
import { newShelter, type NewShelter } from "../../b62/signup";

/** The sign-up data of a new shelter, and the moderator that approves it and its campaigns. */
export type TestShelter = NewShelter & { moderator: Account };

/** The end of the test closes the pages of the moderator, then removes the shelter with its rows and the moderator. */
export const test = base.extend<{ shelter: TestShelter }>({
  shelter: async ({ browser, context }, use) => {
    const moderator = makeMember(null);
    const shelter = { ...newShelter(), moderator };
    try {
      await use(shelter);
    } finally {
      for (const other of browser.contexts()) if (other !== context) await other.close();
      dropShelter(shelter.email);
      removeModerator(moderator);
    }
  },
});
