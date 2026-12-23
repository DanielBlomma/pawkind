"use client";

import { useTranslations } from "next-intl";

import { withField, type Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import { useSaveStatus } from "../../lib/shelterPage/useSaveStatus";
import { EditStatus } from "./EditStatus";
import { PhotoInput } from "./PhotoInput";

/** The upload of a new shelter photo. It replaces the photo of before. One upload at a time. */
export function ShelterPhotoInput({ store, update }: { store: PageStore; update: Update }) {
  const t = useTranslations("ShelterEdit");
  const { status, run } = useSaveStatus();
  const upload = (file: File) => void run(store.photo(file), (photo) => update(withField("photo", photo)));
  return (
    <div className="edit-shelter-photo">
      <PhotoInput
        id="edit-shelter-photo"
        label={t("shelterPhoto")}
        describedBy="edit-photo-status"
        disabled={status === "saving"}
        onFile={upload}
      />
      <EditStatus id="edit-photo-status" status={status} />
    </div>
  );
}
