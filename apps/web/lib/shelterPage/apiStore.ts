import { call } from "./apiCall";
import type { PageStore } from "./store";

/** The store of a logged-in member: each change goes to the API at once (B-75). The page language is the language
 * of a new about text or card text (B-148). */
export function apiStore(shelter: string, locale: string): PageStore {
  const id = encodeURIComponent(shelter);
  const page = `/api/shelters/${id}/page`;
  const person = (key: string) => `${page}/team/${encodeURIComponent(key)}`;
  return {
    about: async (text) => {
      const result = await call<{ about: string | null }>("PUT", `${page}/about`, { json: { about: text, locale } });
      return "ok" in result ? { ok: result.ok.about } : result;
    },
    place: async (place) => {
      const result = await call("PUT", `/api/shelters/${id}/place`, { json: { place } });
      return "ok" in result ? { ok: place } : result;
    },
    photo: async (file) => {
      const result = await call<{ id: string }>("PUT", `${page}/photo`, { file });
      return "ok" in result ? { ok: `/shelters/${id}/page/photos/${result.ok.id}` } : result;
    },
    addPerson: (fields) => call("POST", `${page}/team`, { json: { ...fields, locale } }),
    savePerson: (key, fields) => call("PUT", person(key), { json: { ...fields, locale } }),
    removePerson: (key) => call("DELETE", person(key)),
    personPhoto: (key, file) => call("PUT", `${person(key)}/photo`, { file }),
  };
}
