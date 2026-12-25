import { useLocale } from "next-intl";
import { useState } from "react";

import type { Locale } from "../../i18n/routing";
import { fieldsOf } from "../../lib/shelterPage/cardFields";
import { cardSaver, type CardStatus } from "../../lib/shelterPage/cardSaver";
import type { EditorPerson, Update } from "../../lib/shelterPage/editorPage";
import { savedPerson } from "../../lib/shelterPage/savedTexts";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";

/** The fields are the saved fields again: an error or a hint of before is not true now. */
const clearHint = (old: CardStatus | null) => (old === "saving" || old === "saved" ? old : null);

/** The fields, the status and the saves of one team card (lib/shelterPage/cardSaver.ts). */
export function usePersonCard(person: EditorPerson, store: PageStore, update: Update) {
  const { key } = person;
  const locale = useLocale() as Locale;
  const [fields, setFields] = useState<PersonFields>(fieldsOf(person));
  const [status, setStatus] = useState<CardStatus | null>(person.id ? null : "needName");
  const [saver] = useState(() =>
    cardSaver(
      store,
      person.id ? person : null,
      (next) => setStatus(next ?? clearHint),
      (saved) => update(savedPerson(key, saved, locale)),
    ),
  );
  const change = (patch: Partial<PersonFields>) => setFields((old) => ({ ...old, ...patch }));
  /** On blur: the saver sends the fields only when they are not the saved fields. */
  const saveChanged = () => saver.save(fields);
  /** A saved person can always be hidden, also when a typed field is not valid now (fieldsToSend). */
  const setConsent = (consent: boolean) => {
    setFields({ ...fields, consent });
    saver.save({ ...fields, consent });
  };
  return { fields, status, setStatus, change, saveChanged, setConsent, saver };
}
