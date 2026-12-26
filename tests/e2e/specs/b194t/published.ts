import { makeMember, type Account } from "../b19/accounts";
import { sql } from "../b28/db";
import { dropShelter } from "../b139t/db/drop";
import { newShelter } from "../b62/signup";
import { translatedTitle } from "../b66t/stub";
import { test as base } from "../consoleErrors";
import { publishAsMember } from "./shelter";
import type { Shown } from "./steps";

/**
 * shown: the public campaign of a member, as a donor sees it in en and in ms. A new shelter and a new moderator make it
 * in the browser for each test. All rows are deleted at the end, also after a failure in the setup.
 * words: the title of the campaign. The model stub of the worker translates the title "Stubok Luna".
 */
export const test = base.extend<{ words: string; moderator: Account; shown: Record<"en" | "ms", Shown> }>({
  words: ["Stubok Luna", { option: true }],
  moderator: async ({}, use) => {
    const account = makeMember(null);
    try {
      await use(account);
    } finally {
      sql("DELETE FROM moderators WHERE email = :email", { email: account.email });
    }
  },
  shown: [async ({ browser, moderator, words }, use) => {
    const shelter = newShelter();
    const title = `${words} ${Date.now()}`;
    try {
      const id = await publishAsMember(browser, shelter, moderator, title);
      const campaign = { id, title, animal: "Luna", shelter: shelter.name };
      await use({ en: campaign, ms: { ...campaign, title: translatedTitle(title, "en") } });
    } finally {
      dropShelter(shelter.email);
    }
  }, { timeout: 120_000 }],
});
