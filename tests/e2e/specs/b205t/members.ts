import { expect, test as base, type Browser, type Page } from "@playwright/test";

import { dropShelter } from "../b139t/db/drop";
import { makeMember, removeModerator, type Account } from "../b19/accounts";
import { logIn } from "../b19/login";
import { newShelter, type NewShelter } from "../b62/signup";
import { api } from "../b62t/api";
import { review } from "../b62t/review";
import { consoleErrors } from "../consoleErrors";

/** A logged-in member in an own browser session, with the id of the own approved shelter. */
export type Member = { page: Page; id: string; errors: () => string[] };

async function join(browser: Browser, shelter: NewShelter, moderator: Account): Promise<Member> {
  const page = await (await browser.newContext()).newPage();
  const data = { shelter_name: shelter.name, email: shelter.email, password: shelter.password };
  const answer = await page.request.post(`${api}/auth/signup`, { data });
  expect(answer.status()).toBe(201);
  const id: string = (await answer.json()).shelter_id;
  review("approve", "--shelter", id, "--moderator", moderator.email);
  await page.context().clearCookies();
  const errors = consoleErrors(page);
  await logIn(page, shelter);
  return { page, id, errors };
}

/** Two members of two new shelters. The end of the test deletes only the rows of these shelters and the moderator. */
export const test = base.extend<{ members: [Member, Member] }>({
  members: async ({ browser }, use) => {
    const moderator = makeMember(null);
    const shelters = [newShelter(), newShelter()];
    try {
      const members = await Promise.all(shelters.map((shelter) => join(browser, shelter, moderator)));
      await use([members[0], members[1]]);
    } finally {
      for (const context of browser.contexts()) await context.close();
      for (const { email } of shelters) dropShelter(email);
      removeModerator(moderator);
    }
  },
});
