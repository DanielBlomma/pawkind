import type { Locale } from "../../i18n/routing";
import type { EditorPage, EditorPerson } from "./editorPage";
import type { Person } from "./types";

/** A saved about text. The API gives its language, which is null for no text. The demo store gives no language. */
export type SavedAbout = { about: string | null; about_locale?: Locale | null };

/**
 * The page of the edit mode after a save of the about text (B-148). For the demo, the rule of the API applies here: a
 * text keeps its language, the page language applies only to a text without one, and an empty text has none.
 */
export const savedAbout = ({ about, about_locale }: SavedAbout, pageLocale: Locale) => (page: EditorPage): EditorPage => {
  const demoLocale = about ? (page.about_locale ?? pageLocale) : null;
  return { ...page, about, about_locale: about_locale === undefined ? demoLocale : about_locale };
};

/** The language of a demo card after a save: only a changed role or text gives a card without a language one. */
function demoCardLocale(person: EditorPerson, saved: Partial<Person>, pageLocale: Locale) {
  const changed = saved.role !== person.role || saved.text !== person.text;
  return person.locale ?? (changed ? pageLocale : null);
}

/** The person with the key after a save, with the language of the API or of the demo rule. */
export const savedPerson = (key: string, saved: Partial<Person>, pageLocale: Locale) => (page: EditorPage): EditorPage => ({
  ...page,
  team: page.team.map((person) => {
    if (person.key !== key) return person;
    const locale = saved.locale === undefined ? demoCardLocale(person, saved, pageLocale) : saved.locale;
    return { ...person, ...saved, locale };
  }),
});
