import { logInAs } from "../axeStates/users";
import type { Account } from "../b19/accounts";
import { withSession } from "../donate/b138/shelters";
import { read, type Campaign } from "./campaigns";
import { addMalay, toEnglish } from "./malay";

/** One public campaign of each kind, and the accounts that made them. */
export type Made = {
  english: Campaign & { shelter: string };
  malay: Campaign;
  englishTranslated: Campaign;
  malayTranslated: Campaign;
  milo: Campaign;
  member: Account;
  moderator: Account;
};

/** The member of the shelter adds the Malay campaigns, and the moderator approves them. */
export const makeAll = (member: Account, moderator: Account, ids: { english: string; translated: string }) =>
  withSession((shelterSession) =>
    withSession(async (moderatorSession): Promise<Made> => {
      await logInAs(shelterSession, member, "shelter_member");
      await logInAs(moderatorSession, moderator, "moderator");
      const english = await read(shelterSession, ids.english, "en", false);
      const add = () => addMalay(shelterSession, moderatorSession, english.shelter);
      return {
        english,
        malay: await add(),
        englishTranslated: await read(shelterSession, ids.translated, "en", true),
        malayTranslated: await toEnglish(shelterSession, await add()),
        milo: await read(shelterSession, "milo-vaccines", null, false),
        member,
        moderator,
      };
    }),
  );
