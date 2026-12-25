import type { SavedAbout } from "./savedTexts";
import type { Person } from "./types";

/** The message key (ShelterEdit) of a change that did not save. */
export type EditError = "refused" | "photoRefused" | "forbidden" | "tooMany" | "unavailable";
export type Result<T> = { ok: T } | { error: EditError };

/** The fields of a person that the member types (PersonIn of the API). */
export type PersonFields = Pick<Person, "name" | "role" | "text" | "consent">;

/**
 * The changes of the edit mode. The API store sends them to the API; the demo store only gives the new values,
 * because the demo keeps them in the browser tab (#2749). A photo result is the new photo path.
 */
export interface PageStore {
  about(text: string): Promise<Result<SavedAbout>>;
  place(id: string): Promise<Result<string>>;
  photo(file: File): Promise<Result<string>>;
  addPerson(fields: PersonFields): Promise<Result<Partial<Person>>>;
  savePerson(id: string, fields: PersonFields): Promise<Result<Partial<Person>>>;
  removePerson(id: string): Promise<Result<null>>;
  personPhoto(id: string, file: File): Promise<Result<Partial<Person>>>;
}

/** The error of a refused API answer. A photo can be too large (413), of a wrong type (415) or not an image (422). */
export function editError(status: number, photo = false): EditError {
  if (status === 401 || status === 403) return "forbidden";
  if (status === 429) return "tooMany";
  if (photo && [413, 415, 422].includes(status)) return "photoRefused";
  return status === 422 ? "refused" : "unavailable";
}
