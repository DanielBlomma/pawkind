import type { Person, ShelterPageData } from "../../lib/shelterPage/types";

export const aboutTexts = { en: "We help street dogs.", ms: "Kami membantu anjing jalanan." };
export const cardTexts = {
  en: { role: "Volunteer", text: "Aina walks the dogs." },
  ms: { role: "Sukarelawan", text: "Aina membawa anjing berjalan." },
};
export const pairs = [
  ["en", "ms"],
  ["ms", "en"],
] as const;
type Loc = "en" | "ms";

/** A person with the card texts in this language, and with their translation when translated is true (B-148). */
export function personIn(locale: Loc, translated: boolean): Person {
  const translation = translated ? cardTexts[locale === "en" ? "ms" : "en"] : null;
  const rest = { photo: null, consent: true, demo: false, locale, translation };
  return { id: "p1", name: "Aina", ...cardTexts[locale], ...rest };
}

/** The page of a shelter that wrote its about text in this language. */
export function pageIn(locale: Loc, translated: boolean, team: Person[] = []): ShelterPageData {
  const about_translation = translated ? aboutTexts[locale === "en" ? "ms" : "en"] : null;
  const about = { about: aboutTexts[locale], about_locale: locale, about_translation };
  return { id: "happy-paws", name: "Happy Paws", place: null, photo: null, ...about, team, campaigns: [] };
}
