"use client";

import { useTranslations } from "next-intl";

import type { EditorPerson, Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import { EditStatus } from "./EditStatus";
import { PagePhoto } from "./PagePhoto";
import { PhotoInput } from "./PhotoInput";
import { usePersonActions } from "./usePersonActions";
import type { usePersonCard } from "./usePersonCard";

type Props = {
  id: string;
  person: EditorPerson;
  card: ReturnType<typeof usePersonCard>;
  store: PageStore;
  update: Update;
  onRemoved: () => void;
};

/** The photo area of a card: the photo, the upload with its own status and the remove button (TeamEdit.dc.html). */
export function PersonPhoto({ id, person, card, store, update, onRemoved }: Props) {
  const t = useTranslations("ShelterEdit");
  const { upload, remove, photoStatus, uploading } = usePersonActions(person, card, store, update);
  const busy = card.status === "saving" || uploading;
  const name = card.fields.name.trim();
  return (
    <>
      <div className="team-photo">
        {person.photo && <PagePhoto photo={person.photo} name={name || person.role} demo={person.demo} />}
        <PhotoInput
          id={`${id}-photo`}
          label={person.photo ? t("changePhoto") : t("uploadPhoto")}
          describedBy={`${id}-name ${id}-photo-status`}
          disabled={!person.id || busy}
          onFile={upload}
        />
        <button
          type="button"
          className="team-remove"
          aria-label={name ? t("remove", { name }) : t("removeUnnamed")}
          disabled={busy}
          onClick={() => remove(onRemoved)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
          </svg>
        </button>
      </div>
      <EditStatus id={`${id}-photo-status`} status={photoStatus} />
    </>
  );
}
