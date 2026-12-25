"use client";

import { useLocale, useTranslations } from "next-intl";

import type { EditorPerson, Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import { EditStatus } from "./EditStatus";
import { PersonPhoto } from "./PersonPhoto";
import { PersonTexts } from "./PersonTexts";
import { usePersonCard } from "./usePersonCard";

type Props = { person: EditorPerson; store: PageStore; update: Update; onRemoved: () => void };

/** One team card in place: photo, role, name, short text and the consent of the person (#2749). */
export function PersonEditor({ person, store, update, onRemoved }: Props) {
  const t = useTranslations("ShelterEdit");
  const pageLocale = useLocale();
  const card = usePersonCard(person, store, update);
  const id = `person-${person.key}`;
  return (
    <li className="team-card team-card--edit">
      <PersonPhoto id={id} person={person} card={card} store={store} update={update} onRemoved={onRemoved} />
      <PersonTexts id={id} lang={person.locale ?? pageLocale} fields={card.fields} change={card.change} onBlur={card.saveChanged} />
      <label className="edit-consent">
        <input type="checkbox" checked={card.fields.consent} onChange={(e) => card.setConsent(e.target.checked)} />
        {t("consent")}
      </label>
      {/* The saved consent: the person is hidden only when the API has no consent. */}
      {!person.consent && <p className="edit-hidden">{t("hidden")}</p>}
      <EditStatus id={`${id}-status`} status={card.status} />
    </li>
  );
}
