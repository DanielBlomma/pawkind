import type { SavedAbout } from "./savedTexts";
import type { Person } from "./types";

/** The message key (ShelterEdit) of a change that did not save. */
export type EditError = "refused" | "photoRefused" | "photoPixels" | "forbidden" | "tooMany" | "unavailable";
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

/** The error of a refused API answer. */
export function editError(status: number): EditError {
  if (status === 401 || status === 403) return "forbidden";
  if (status === 429) return "tooMany";
  return status === 422 ? "refused" : "unavailable";
}

/** The start of the 413 detail for too many pixels (TOO_MANY_PIXELS in services/api/app/photos/clean.py). */
const tooManyPixels = "Image too large:";

/** The error of a refused photo: too many pixels (B-197), or more than 5 MB (413), a wrong type (415), no image (422). */
export function photoError(status: number, detail: unknown): EditError {
  if (![413, 415, 422].includes(status)) return editError(status);
  const pixels = status === 413 && typeof detail === "string" && detail.startsWith(tooManyPixels);
  return pixels ? "photoPixels" : "photoRefused";
}
