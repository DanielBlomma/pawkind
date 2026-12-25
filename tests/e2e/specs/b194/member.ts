import { logInAs, signUpShelter } from "../axeStates/users";
import { makeMember } from "../b19/accounts";
import { sql } from "../b28/db";
import { test as base } from "../consoleErrors";
import { dropShelter, withSession } from "../donate/b138/shelters";
import { addCampaigns, type Member } from "./setup";

/**
 * Makes the campaigns of a new shelter and gives them to the tests. All rows of the shelter (also the donations) and the
 * moderator are deleted at the end, also when a test or a step of the setup fails.
 */
async function withMember(use: (made: Member) => Promise<void>) {
  const account = makeMember(null);
  let shelter: Awaited<ReturnType<typeof signUpShelter>> | undefined;
  try {
    const made = await withSession((moderator) =>
      withSession(async (member) => {
        await logInAs(moderator, account, "moderator");
        shelter = await signUpShelter(member);
        return addCampaigns(member, moderator, shelter);
      }),
    );
    await use(made);
  } finally {
    if (shelter) dropShelter(shelter.id);
    sql("DELETE FROM moderators WHERE email = :email", { email: account.email });
  }
}

/** member: the campaigns of one new shelter for each worker. */
export const test = base.extend<object, { member: Member }>({
  member: [async ({}, use) => withMember(use), { scope: "worker" }],
});
