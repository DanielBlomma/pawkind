import { randomUUID } from "node:crypto";

import type { APIRequestContext } from "@playwright/test";

import { api } from "../../axeStates/users";
import type { Loc } from "../../b19/login";
import { addPhoto } from "../../b32t/photo";
import { post } from "./shelters";

const careNeed = { en: "Eye surgery", ms: "Pembedahan mata" };

/** A new API draft of the shelter with a random animal name. It gives the campaign id and the animal name. */
export async function makeDraft(session: APIRequestContext, shelter: string, locale: Loc = "en") {
  const name = `Comel ${randomUUID().slice(0, 6)}`;
  const evidence = { name: "vet.pdf", type: "application/pdf" };
  const facts = { animal_name: name, species: "cat", care_need: careNeed[locale], target: 300, evidence };
  const made = await post(session, `/shelters/${shelter}/campaigns`, { locale, facts });
  return { id: made.id as string, name };
}

/** A new draft with a photo, sent to the review of the moderator. */
export async function sentDraft(session: APIRequestContext, shelter: string, locale: Loc = "en") {
  const draft = await makeDraft(session, shelter, locale);
  await addPhoto(session, `${api}/shelters/${shelter}/campaigns/${draft.id}`, {});
  await post(session, `/shelters/${shelter}/campaigns/${draft.id}/publish`, { revision: 1 });
  return draft;
}
