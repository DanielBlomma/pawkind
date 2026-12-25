import type { Person, ShelterPageData } from "./types";

/** A person of the edit mode. key stays the same when a new person gets its id from the first save. */
export type EditorPerson = Person & { key: string };
export type EditorPage = Omit<ShelterPageData, "team"> & { team: EditorPerson[] };

export function editorPage(page: ShelterPageData): EditorPage {
  return { ...page, team: page.team.map((person) => ({ ...person, key: person.id })) };
}

/** A new empty card. Its id is empty until the first save. */
export function newPerson(): EditorPerson {
  const empty = { id: "", name: "", role: "", text: "", photo: null, consent: false, demo: false, locale: null, translation: null };
  return { ...empty, key: crypto.randomUUID() };
}

/** The page with this change of the person with the key. */
export function withPerson(page: EditorPage, key: string, change: Partial<Person>): EditorPage {
  return { ...page, team: page.team.map((person) => (person.key === key ? { ...person, ...change } : person)) };
}

/** A change of the page. It is false when the tab refuses to keep it (demo). */
export type Update = (change: (page: EditorPage) => EditorPage) => boolean;

/** The changes for update (lib/shelterPage/useEditablePage.ts): one field, and a person added, changed or removed. */
export const withField =
  <K extends "place" | "photo">(field: K, value: EditorPage[K]) =>
  (page: EditorPage): EditorPage => ({ ...page, [field]: value });
export const changedPerson = (key: string, change: Partial<Person>) => (page: EditorPage) =>
  withPerson(page, key, change);
export const addedPerson = (person: EditorPerson) => (page: EditorPage) => ({ ...page, team: [...page.team, person] });
export const removedPerson = (key: string) => (page: EditorPage) => ({
  ...page,
  team: page.team.filter((person) => person.key !== key),
});
