import { fieldsOf, sameFields, typed, validFields as valid } from "./cardFields";
import { serialSaver } from "./serialSaver";
import type { EditError, PageStore, PersonFields } from "./store";
import type { Person } from "./types";

export type CardStatus = "saving" | "saved" | "needName" | EditError;
/** status null: the fields are the saved fields again, so an old error or hint is not true now. */
export type CardOutcome = { status: CardStatus | null; person?: Partial<Person> };

/**
 * The saves of one team card, one at a time (serialSaver), with the id of the first POST. The name and the role must
 * not be empty. first: the saved person, or null for a new card.
 */
export function cardSaver(store: PageStore, first: Person | null, report: (outcome: CardOutcome) => void) {
  let id = first?.id ?? "";
  const saver = serialSaver<PersonFields>(first && fieldsOf(first), sameFields, async (fields) => {
    if (!valid(fields)) return (report({ status: "needName" }), false);
    report({ status: "saving" });
    const result = id ? await store.savePerson(id, fields) : await store.addPerson(fields);
    if (!("ok" in result)) return (report({ status: result.error }), false);
    id = result.ok.id ?? id;
    report({ status: "saved", person: typed({ ...result.ok, id }) });
    return true;
  }, () => report({ status: null }));
  return {
    save: saver.save,
    busy: saver.busy,
    id: () => id,
    /** The consent of a saved person, also when the typed fields are not valid: the person can always be hidden. */
    consent(fields: PersonFields, consent: boolean) {
      const saved = saver.confirmed();
      saver.save(valid(fields) || !saved ? { ...fields, consent } : { ...saved, consent });
    },
  };
}
