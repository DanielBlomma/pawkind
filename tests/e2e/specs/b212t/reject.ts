import { logInAs } from "../axeStates/users";
import { publicCampaign } from "../b194/publicCampaign";
import { post, withSession } from "../donate/b138/shelters";
import { read, type Session } from "./campaigns";
import type { Made } from "./made";

const asModerator = <T>(made: Made, steps: (session: Session) => Promise<T>) =>
  withSession(async (session) => {
    await logInAs(session, made.moderator, "moderator");
    return steps(session);
  });

/** A second public campaign with only an English text. */
export const addEnglish = (made: Made) =>
  asModerator(made, (moderator) =>
    withSession(async (member) => {
      await logInAs(member, made.member, "shelter_member");
      const { id } = await publicCampaign(member, moderator, made.english.shelter);
      return read(member, id, "en", false);
    }),
  );

/** The moderator rejects the public campaign after a report. */
export const reject = (made: Made, id: string) =>
  asModerator(made, async (session) => {
    await post(session, `/campaigns/${id}/reports`, { reason: "wrong_facts" });
    await post(session, `/moderation/campaigns/${id}/reject`, { reason: "The report is correct." });
  });
