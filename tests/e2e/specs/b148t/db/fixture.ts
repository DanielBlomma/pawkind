import { expect, type Page } from "@playwright/test";

import { dropShelter } from "../../b139t/db/drop";
import { makeMember } from "../../b19/accounts";
import type { Loc } from "../../b19/login";
import { sql } from "../../b28/db";
import { newShelter, signUpWith } from "../../b62/signup";
import { review, waitingIdOf } from "../../b62t/review";
import { consoleErrors, test as base } from "../../consoleErrors";
import { clearStub } from "../stub";

type Fixtures = { source: Loc; shelter: string; visitor: Page };

/**
 * source: the language in which the member writes. shelter: the id of a new approved shelter, and page is logged in as
 * its member. Its rows and the moderator are deleted after the test, also after a failure in the setup. visitor: a
 * page with no login, which also fails the test on a console error.
 */
export const test = base.extend<Fixtures>({
  source: ["en", { option: true }],
  shelter: async ({ page, source }, use) => {
    const { name, email, password } = newShelter();
    const moderator = makeMember(null).email;
    clearStub();
    try {
      await signUpWith(page, { name, email, password }, source);
      await expect(page).toHaveURL(`/${source}/shelters`);
      const id = waitingIdOf(email);
      review("approve", "--shelter", id, "--moderator", moderator);
      await use(id);
    } finally {
      dropShelter(email);
      sql("DELETE FROM moderators WHERE email = :email", { email: moderator });
      clearStub();
    }
  },
  visitor: async ({ browser, baseURL }, use) => {
    const context = await browser.newContext({ baseURL });
    try {
      const page = await context.newPage();
      const errors = consoleErrors(page);
      await use(page);
      expect(errors(), "the console of the visitor").toEqual([]);
    } finally {
      await context.close();
    }
  },
});
