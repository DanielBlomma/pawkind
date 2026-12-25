import { photoDataUrl } from "../photoDataUrl";
import type { PageStore, PersonFields, Result } from "./store";

/** A small JPEG copy of the photo for the tab, or an error when the browser cannot read the photo. */
async function tabPhoto(file: File): Promise<Result<string>> {
  try {
    return { ok: await photoDataUrl(file) };
  } catch {
    return { error: "photoRefused" };
  }
}

/** The texts without the spaces at the two ends, as the API keeps them. */
const trimmed = ({ name, role, text, consent }: PersonFields) => ({
  name: name.trim(),
  role: role.trim(),
  text: text.trim(),
  consent,
});

/** The store of the demo shelter: it calls no API, so each change stays in the browser tab (#2749). */
export const demoStore: PageStore = {
  about: async (text) => ({ ok: { about: text.trim() || null } }),
  place: async (place) => ({ ok: place }),
  photo: tabPhoto,
  addPerson: async (fields) => ({ ok: { id: crypto.randomUUID(), ...trimmed(fields), photo: null, demo: false } }),
  savePerson: async (id, fields) => ({ ok: { id, ...trimmed(fields) } }),
  removePerson: async () => ({ ok: null }),
  personPhoto: async (id, file) => {
    const result = await tabPhoto(file);
    return "ok" in result ? { ok: { id, photo: result.ok } } : result;
  },
};
