import type { PersonFields } from "./store";
import type { Person } from "./types";

/** The fields that the member types, as the API takes them (PersonIn). */
export const fieldsOf = ({ name, role, text, consent }: PersonFields): PersonFields => ({ name, role, text, consent });

export const sameFields = (a: PersonFields, b: PersonFields) =>
  a.name.trim() === b.name.trim() && a.role.trim() === b.role.trim() && a.text.trim() === b.text.trim() && a.consent === b.consent;

export const validFields = (fields: PersonFields) => fields.name.trim() !== "" && fields.role.trim() !== "";

/** Only the id and the typed fields of a saved person: a photo upload of the same time keeps its photo. */
export const typed = ({ id, name, role, text, consent }: Partial<Person>): Partial<Person> => ({
  id,
  name,
  role,
  text,
  consent,
});
