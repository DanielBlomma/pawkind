import { expect } from "@playwright/test";

import { api } from "../axeStates/users";
import type { Loc } from "../b19/login";
import { publicCampaign } from "../b194/publicCampaign";
import { approveShelter, type Session, type Shelter } from "../b194/setup";
import { setTranslation } from "../b66/db";
import { other, textIn } from "./texts";

type Cause = "rescue" | "food" | "sterilisation";

/** Makes the four campaigns, and checks in the API that each one has only its original text, or also a translation. */
export async function addSponsorCampaigns(member: Session, moderator: Session, shelter: Shelter) {
  await approveShelter(member, moderator, shelter);
  const add = async (locale: Loc, cause: Cause, translated: boolean) => {
    const { id, animal } = await publicCampaign(member, moderator, shelter.id, { locale, cause });
    const [original, second] = [textIn[locale](animal.name), textIn[other[locale]](animal.name)];
    if (translated) setTranslation(id, other[locale], { ...second, story: "Comel." });
    const shown = translated ? second : original;
    const text = { [locale]: original, [other[locale]]: shown } as Record<Loc, typeof original>;
    const answer = await (await member.get(`${api}/campaigns/${id}`)).json();
    const { name, purpose, original_locale, raised } = answer;
    expect({ name, purpose, original_locale, translated: answer.translated, raised }).toEqual({
      name: { en: text.en.name, ms: text.ms.name },
      purpose: { en: text.en.purpose, ms: text.ms.purpose },
      original_locale: locale,
      translated,
      raised: 0,
    });
    return { id, cause, text };
  };
  return {
    en: await add("en", "rescue", false),
    enTranslated: await add("en", "rescue", true),
    ms: await add("ms", "food", false),
    msTranslated: await add("ms", "sterilisation", true),
  };
}

export type Campaigns = Awaited<ReturnType<typeof addSponsorCampaigns>>;
export type Campaign = Campaigns["en"];
