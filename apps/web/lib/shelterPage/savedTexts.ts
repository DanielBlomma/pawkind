import type { Locale } from "../../i18n/routing";
import type { EditorPage } from "./editorPage";
import type { Person } from "./types";

/**
 * The language of a saved text on the page of the edit mode, with the rule of the API (B-148): a text keeps its
 * language, and the page language applies only to a text without one. An empty about text has no language.
 */
export const savedAbout = (about: string | null, pageLocale: Locale) => (page: EditorPage): EditorPage => ({
  ...page,
  about,
  about_locale: about ? (page.about_locale ?? pageLocale) : null,
});

/** The person with the key after a save. The first save of a new card gives it its language. */
export const savedPerson = (key: string, saved: Partial<Person>, pageLocale: Locale) => (page: EditorPage): EditorPage => ({
  ...page,
  team: page.team.map((person) =>
    person.key === key ? { ...person, ...saved, locale: person.locale ?? pageLocale } : person,
  ),
});
