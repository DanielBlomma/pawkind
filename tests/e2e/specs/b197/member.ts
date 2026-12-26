import { expect, test as base } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { logIn } from "../b19/login";
import { sql } from "../b28/db";
import { dropShelter } from "../b139t/db/drop";
import { newShelter } from "../b62/signup";
import { api } from "../b62t/api";
import { review } from "../b62t/review";

/** own: the id of a new approved shelter. Its member is logged in, and all rows of the test are deleted at the end. */
export const test = base.extend<{ own: string }>({
  own: async ({ page, request }, use) => {
    const shelter = newShelter();
    const moderator = makeMember(null);
    const data = { shelter_name: shelter.name, email: shelter.email, password: shelter.password };
    try {
      const answer = await request.post(`${api}/auth/signup`, { data });
      expect(answer.status()).toBe(201);
      const id: string = (await answer.json()).shelter_id;
      review("approve", "--shelter", id, "--moderator", moderator.email);
      await logIn(page, shelter);
      await use(id);
    } finally {
      dropShelter(shelter.email);
      sql("DELETE FROM moderators WHERE email = :email", { email: moderator.email });
    }
  },
});
