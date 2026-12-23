import type { EditError, PageStore, PersonFields } from "./store";
import type { Person } from "./types";

export type CardStatus = "saving" | "saved" | "needName" | EditError;
export type CardOutcome = { status: CardStatus; person?: Partial<Person> };

/**
 * The saves of one team card, one at a time. A save while another runs only keeps the newest fields, and they go
 * after the running save, with the id of the first POST. Thus a blur and a click on the checkbox never make two
 * persons, and an old value never comes after a new one. The name and the role must not be empty.
 */
export function cardSaver(store: PageStore, firstId: string, report: (outcome: CardOutcome) => void) {
  let id = firstId;
  let running = false;
  let wanted: PersonFields | null = null;

  async function send(fields: PersonFields) {
    if (!fields.name.trim() || !fields.role.trim()) return report({ status: "needName" });
    report({ status: "saving" });
    const result = id ? await store.savePerson(id, fields) : await store.addPerson(fields);
    if (!("ok" in result)) return report({ status: result.error });
    id = result.ok.id ?? id;
    report({ status: "saved", person: result.ok });
  }

  async function run() {
    running = true;
    while (wanted) {
      const fields = wanted;
      wanted = null;
      await send(fields);
    }
    running = false;
  }

  return {
    save(fields: PersonFields) {
      wanted = fields;
      if (!running) void run();
    },
    busy: () => running,
    id: () => id,
  };
}
