import type { PersonFields } from "./store";
import type { Person } from "./types";

/** The fields that the member types, as the API takes them (PersonIn). */
export const fieldsOf = ({ name, role, text, consent }: PersonFields): PersonFields => ({ name, role, text, consent });

export const sameFields = (a: PersonFields, b: PersonFields) =>
  a.name.trim() === b.name.trim() && a.role.trim() === b.role.trim() && a.text.trim() === b.text.trim() && a.consent === b.consent;

export const validFields = (fields: PersonFields) => fields.name.trim() !== "" && fields.role.trim() !== "";

/**
 * Only the id, the typed fields and their language (the demo store gives none, B-148) of a saved person: a photo
 * upload of the same time keeps its photo.
 */
export const typed = ({ id, name, role, text, consent, locale }: Partial<Person>): Partial<Person> => ({
  id,
  name,
  role,
  text,
  consent,
  locale,
});

/**
 * The fields to send, decided when the request starts: the typed fields when they are valid. Else only a change of
 * the consent, with the last confirmed texts, so a saved person can always be hidden. Else null (no save).
 */
export function fieldsToSend(fields: PersonFields, confirmed: PersonFields | null): PersonFields | null {
  if (validFields(fields)) return fieldsOf(fields);
  if (confirmed && fields.consent !== confirmed.consent) return { ...confirmed, consent: fields.consent };
  return null;
}
