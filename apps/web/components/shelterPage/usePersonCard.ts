import { useState } from "react";

import { cardSaver, type CardStatus } from "../../lib/shelterPage/cardSaver";
import { withPerson, type EditorPerson, type Update } from "../../lib/shelterPage/editorPage";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";

/** The fields, the status and the saves of one team card (lib/shelterPage/cardSaver.ts). */
export function usePersonCard(person: EditorPerson, store: PageStore, update: Update) {
  const { key, name, role, text, consent } = person;
  const [fields, setFields] = useState<PersonFields>({ name, role, text, consent });
  const [status, setStatus] = useState<CardStatus | null>(person.id ? null : "needName");
  const [saver] = useState(() =>
    cardSaver(store, person.id, ({ status: next, person: saved }) => {
      const kept = !saved || update((page) => withPerson(page, key, saved));
      setStatus(kept ? next : "unavailable");
    }),
  );
  const change = (patch: Partial<PersonFields>) => setFields((old) => ({ ...old, ...patch }));
  /** On blur: save when a field is not the same as the saved person. */
  const saveChanged = () => {
    const same = fields.name === name && fields.role === role && fields.text === text;
    if (!same || !person.id) saver.save(fields);
  };
  const setConsent = (value: boolean) => {
    const next = { ...fields, consent: value };
    setFields(next);
    saver.save(next);
  };
  return { fields, status, setStatus, change, saveChanged, setConsent, saver };
}
