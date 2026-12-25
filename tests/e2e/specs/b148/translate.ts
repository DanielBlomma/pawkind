import { sql } from "../b28/db";
import type { Loc } from "../b75/shelter";

export const shelter = "johor-furry-friends";
export const translated = { about: "Teks tentang dalam Bahasa Melayu.", role: "Sukarelawan", text: "Teks kad dalam Bahasa Melayu." };
const team = "FROM shelters s WHERE t.shelter_id = s.id AND s.slug = :shelter";

/** Saves a translation of the about text and of each card, as the worker does after its checks (B-148). */
export function addTranslations() {
  const { about, ...card } = translated;
  sql("UPDATE shelters SET about_translation = :about WHERE slug = :shelter", { shelter, about });
  sql(`UPDATE team_members t SET translation = CAST(:card AS jsonb) ${team}`, { shelter, card: JSON.stringify(card) });
}

/** The language of the seed texts, for the page in each language. */
export function setSource(locale: Loc) {
  sql("UPDATE shelters SET about_locale = :locale WHERE slug = :shelter", { shelter, locale });
  sql(`UPDATE team_members t SET locale = :locale ${team}`, { shelter, locale });
}

/** The seed state again: texts in English with no translation. */
export function restore() {
  setSource("en");
  sql("UPDATE shelters SET about_translation = NULL WHERE slug = :shelter", { shelter });
  sql(`UPDATE team_members t SET translation = NULL ${team}`, { shelter });
}
