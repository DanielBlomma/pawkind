import { fieldsOf, fieldsToSend, sameFields, typed } from "./cardFields";
import { serialSaver } from "./serialSaver";
import type { EditError, PageStore, PersonFields } from "./store";
import type { Person } from "./types";

export type CardStatus = "saving" | "saved" | "needName" | EditError;

/**
 * The saves of one team card, one at a time (serialSaver), with the id of the first POST. report gives the status;
 * null means that the fields are the saved fields again. apply keeps the saved person on the page; when it is false
 * (the tab refuses the demo change), the save is not confirmed and the next blur tries again.
 */
export function cardSaver(
  store: PageStore,
  first: Person | null,
  report: (status: CardStatus | null) => void,
  apply: (person: Partial<Person>) => boolean,
) {
  let id = first?.id ?? "";
  const send = async (fields: PersonFields, confirmed: PersonFields | null) => {
    const sending = fieldsToSend(fields, confirmed);
    if (!sending) return (report("needName"), null);
    report("saving");
    const result = id ? await store.savePerson(id, sending) : await store.addPerson(sending);
    if (!("ok" in result)) return (report(result.error), null);
    const savedId = result.ok.id ?? id;
    if (!apply(typed({ ...result.ok, id: savedId }))) return (report("unavailable"), null);
    id = savedId;
    report("saved");
    return sending;
  };
  const saver = serialSaver<PersonFields>(first && fieldsOf(first), sameFields, send, () => report(null));
  return { save: saver.save, busy: saver.busy, id: () => id };
}
