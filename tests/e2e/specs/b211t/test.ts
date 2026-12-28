import { logInAs } from "../axeStates/users";
import { dropShelter } from "../b139t/db/drop";
import { makeMember } from "../b19/accounts";
import { sql } from "../b28/db";
import type { Member } from "../b194/setup";
import { test as base } from "../b195t/test";
import { withSession } from "../donate/b138/shelters";
import { malayCampaign, type Campaign } from "./malay";

type Made = Member & { login: { email: string; password: string } };

/**
 * Makes the Malay campaign of the member shelter. At the end, also after a failure, it deletes the shelter with all its
 * rows and then the moderator: the audit rows of the shelter keep the moderator. The member fixture finds no shelter then.
 */
async function withMalay({ login, campaign }: Made, use: (malay: Campaign) => Promise<void>) {
  const account = makeMember(null);
  try {
    const malay = await withSession((moderator) =>
      withSession(async (member) => {
        await logInAs(moderator, account, "moderator");
        await logInAs(member, login, "shelter_member");
        return malayCampaign(member, moderator, campaign.id);
      }),
    );
    await use(malay);
  } finally {
    dropShelter(login.email);
    sql("DELETE FROM moderators WHERE email = :email", { email: account.email });
  }
}

/** malay: a third public campaign of the member shelter. */
export const test = base.extend<object, { malay: Campaign }>({
  malay: [async ({ member }, use) => withMalay(member, use), { scope: "worker" }],
});
