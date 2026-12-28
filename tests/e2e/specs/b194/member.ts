import { logInAs, signUpShelter } from "../axeStates/users";
import { dropShelter } from "../b139t/db/drop";
import { makeMember } from "../b19/accounts";
import { sql } from "../b28/db";
import { newShelter } from "../b62/signup";
import { test as base } from "../consoleErrors";
import { withSession } from "../donate/b138/shelters";
import { addCampaigns, type Member as Campaigns, type Session, type Shelter } from "./setup";

/** The campaigns, and the login of the shelter that made them. */
type Login = { login: { email: string; password: string } };
type Member = Campaigns & Login;
type Add<T> = (member: Session, moderator: Session, shelter: Shelter) => Promise<T>;

/**
 * Makes the campaigns of a new shelter with add, and gives them to the tests. All rows of the shelter (also the donations) and the
 * moderator are deleted at the end, also when a test, a step of the setup or the first deletion fails.
 */
export async function withMember<T>(add: Add<T>, use: (made: T & Login) => Promise<void>) {
  const account = makeMember(null);
  const shelter = newShelter();
  try {
    const made = await withSession((moderator) =>
      withSession(async (member) => {
        await logInAs(moderator, account, "moderator");
        return add(member, moderator, await signUpShelter(member, shelter));
      }),
    );
    await use({ ...made, login: shelter });
  } finally {
    try {
      dropShelter(shelter.email);
    } finally {
      sql("DELETE FROM moderators WHERE email = :email", { email: account.email });
    }
  }
}

/** member: the campaigns of one new shelter for each worker. */
export const test = base.extend<object, { member: Member }>({
  member: [async ({}, use) => withMember(addCampaigns, use), { scope: "worker" }],
});
