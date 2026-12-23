import { withPerson, type EditorPerson, type Update } from "../../lib/shelterPage/editorPage";
import type { PageStore } from "../../lib/shelterPage/store";
import type { usePersonCard } from "./usePersonCard";

type Card = ReturnType<typeof usePersonCard>;

/** The photo upload and the removal of a team card. A new card has no id, so it has no photo before its first save. */
export function usePersonActions(person: EditorPerson, card: Card, store: PageStore, update: Update) {
  const upload = async (file: File) => {
    const id = card.saver.id();
    if (!id) return;
    card.setStatus("saving");
    const result = await store.personPhoto(id, file);
    if (!("ok" in result)) return card.setStatus(result.error);
    card.setStatus(update((page) => withPerson(page, person.key, result.ok)) ? "saved" : "unavailable");
  };
  const remove = async (onRemoved: () => void) => {
    const id = card.saver.id();
    if (id) {
      card.setStatus("saving");
      const result = await store.removePerson(id);
      if (!("ok" in result)) return card.setStatus(result.error);
    }
    const kept = update((page) => ({ ...page, team: page.team.filter((other) => other.key !== person.key) }));
    if (kept) onRemoved();
    else card.setStatus("unavailable");
  };
  return { upload, remove };
}
