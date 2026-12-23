import { useState } from "react";

import type { CardStatus } from "../../lib/shelterPage/cardSaver";
import { changedPerson, removedPerson, type EditorPerson, type Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import type { usePersonCard } from "./usePersonCard";

type Card = ReturnType<typeof usePersonCard>;

/** The photo upload and the removal of a team card. A new card has no id, so it has no photo before its first save. */
export function usePersonActions(person: EditorPerson, card: Card, store: PageStore, update: Update) {
  // The upload has its own status: it never replaces an error of a text or consent save.
  const [photoStatus, setPhotoStatus] = useState<CardStatus | null>(null);
  const upload = async (file: File) => {
    const id = card.saver.id();
    if (!id) return;
    setPhotoStatus("saving");
    const result = await store.personPhoto(id, file);
    if (!("ok" in result)) return setPhotoStatus(result.error);
    // Only the photo: a text save of the same time keeps its fields.
    setPhotoStatus(update(changedPerson(person.key, { photo: result.ok.photo })) ? "saved" : "unavailable");
  };
  const remove = async (onRemoved: () => void) => {
    const id = card.saver.id();
    if (id) {
      card.setStatus("saving");
      const result = await store.removePerson(id);
      if (!("ok" in result)) return card.setStatus(result.error);
    }
    const kept = update(removedPerson(person.key));
    if (kept) onRemoved();
    else card.setStatus("unavailable");
  };
  return { upload, remove, photoStatus, uploading: photoStatus === "saving" };
}
