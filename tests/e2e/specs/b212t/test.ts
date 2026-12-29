import { dropShelter } from "../b139t/db/drop";
import { makeMember, removeModerator } from "../b19/accounts";
import { test as base } from "../b194/member";
import { sql } from "../b28/db";
import { emptyAccount } from "../donate/b119/donor";
import { makeAll, type Made } from "./made";

/** made: the campaigns, for each worker. donor: the email of a new donor. Each deletes its rows, also after a failure. */
export const test = base.extend<{ donor: string }, { made: Made }>({
  made: [async ({ member }, use) => {
    const moderator = makeMember(null);
    try {
      await use(await makeAll(member.login, moderator, { english: member.campaign.id, translated: member.translated.id }));
    } finally {
      // The audit rows of the shelter keep the moderator, so the shelter goes first.
      dropShelter(member.login.email);
      removeModerator(moderator);
    }
  }, { scope: "worker" }],
  donor: async ({}, use) => {
    const email = await emptyAccount();
    try {
      await use(email);
    } finally {
      sql("DELETE FROM donation_simulations WHERE donor_id = (SELECT id FROM donors WHERE email = :email)", { email });
      sql("DELETE FROM donors WHERE email = :email", { email });
    }
  },
});
