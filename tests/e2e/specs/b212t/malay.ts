import { api } from "../axeStates/users";
import { addPhoto } from "../b32t/photo";
import { setTranslation } from "../b66/db";
import { translationEnds } from "../b194/translate";
import { post } from "../donate/b138/shelters";
import { read, type Campaign, type Session } from "./campaigns";

/** A new public campaign that the shelter wrote in Malay. The worker has no model key, so it has no translation. */
export async function addMalay(member: Session, moderator: Session, shelter: string) {
  const campaigns = `/shelters/${shelter}/campaigns`;
  const evidence = { name: "vet.pdf", type: "application/pdf" };
  const facts = { animal_name: `Manja ${Date.now()}`, species: "cat", care_need: "Pembedahan mata", target: 300, evidence };
  const { id } = await post(member, campaigns, { locale: "ms", facts });
  await addPhoto(member, `${api}${campaigns}/${id}`, {});
  await post(member, `${campaigns}/${id}/publish`, { revision: 1 });
  await translationEnds(id);
  await post(moderator, `/moderation/campaigns/${id}/approve`, { cause: "medical" });
  return read(member, id, "ms", false);
}

/** The Malay campaign gets an English translation, as the worker saves it. */
export async function toEnglish(session: Session, { id, name }: Campaign) {
  setTranslation(id, "en", { name: `English title of ${name.ms}`, purpose: "Eye surgery.", story: "A cat." });
  return read(session, id, "ms", true);
}
