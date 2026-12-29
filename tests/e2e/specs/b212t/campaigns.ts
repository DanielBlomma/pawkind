import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../axeStates/users";

type Text = { en: string; ms: string };
export type Campaign = { id: string; name: Text };
export type Session = APIRequestContext;

/** The public campaign in the API. Before a donation, its original language and its translation are as the test needs. */
export async function read(session: Session, id: string, original_locale: "en" | "ms" | null, translated: boolean) {
  const answer = await session.get(`${api}/campaigns/${id}`);
  expect(answer.status()).toBe(200);
  const campaign = await answer.json();
  expect(campaign).toMatchObject({ original_locale, translated });
  const { en, ms } = campaign.name as Text;
  // Without a translation, the API gives the original text in each language.
  expect(en === ms).toBe(original_locale !== null && !translated);
  return { id, name: { en, ms }, shelter: campaign.shelter.id as string };
}
