import { useState } from "react";

import { fieldsOf } from "../../lib/shelterPage/cardFields";
import { cardSaver, type CardStatus } from "../../lib/shelterPage/cardSaver";
import { changedPerson, type EditorPerson, type Update } from "../../lib/shelterPage/editorPage";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";

/** The fields are the saved fields again: an error or a hint of before is not true now. */
const clearHint = (old: CardStatus | null) => (old === "saving" || old === "saved" ? old : null);

/** The fields, the status and the saves of one team card (lib/shelterPage/cardSaver.ts). */
export function usePersonCard(person: EditorPerson, store: PageStore, update: Update) {
  const { key } = person;
  const [fields, setFields] = useState<PersonFields>(fieldsOf(person));
  const [status, setStatus] = useState<CardStatus | null>(person.id ? null : "needName");
  const [saver] = useState(() =>
    cardSaver(store, person.id ? person : null, ({ status: next, person: saved }) => {
      if (saved && !update(changedPerson(key, saved))) return setStatus("unavailable");
      setStatus(next ?? clearHint);
    }),
  );
  const change = (patch: Partial<PersonFields>) => setFields((old) => ({ ...old, ...patch }));
  /** On blur: the saver sends the fields only when they are not the saved fields. */
  const saveChanged = () => saver.save(fields);
  /** A saved person can always be hidden, also when a typed field is not valid now. */
  const setConsent = (consent: boolean) => {
    setFields({ ...fields, consent });
    saver.consent(fields, consent);
  };
  return { fields, status, setStatus, change, saveChanged, setConsent, saver };
}
