import type { Person, ShelterPageData } from "./types";

/** A person of the edit mode. key stays the same when a new person gets its id from the first save. */
export type EditorPerson = Person & { key: string };
export type EditorPage = Omit<ShelterPageData, "team"> & { team: EditorPerson[] };

export function editorPage(page: ShelterPageData): EditorPage {
  return { ...page, team: page.team.map((person) => ({ ...person, key: person.id })) };
}

/** A new empty card. Its id is empty until the first save. */
export function newPerson(): EditorPerson {
  const empty = { id: "", name: "", role: "", text: "", photo: null, consent: false, demo: false };
  return { ...empty, key: crypto.randomUUID() };
}

/** The page with this change of the person with the key. */
export function withPerson(page: EditorPage, key: string, change: Partial<Person>): EditorPage {
  return { ...page, team: page.team.map((person) => (person.key === key ? { ...person, ...change } : person)) };
}

/** A change of the page. It is false when the tab refuses to keep it (demo). */
export type Update = (change: (page: EditorPage) => EditorPage) => boolean;
