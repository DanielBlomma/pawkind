import { expect, test, vi } from "vitest";

import { cardSaver, type CardStatus } from "../../lib/shelterPage/cardSaver";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";

const person = { id: "p1", name: "Aina", role: "Nurse", text: "", photo: "/a.jpg", consent: true, demo: false, locale: null, translation: null };

test("a demo save that the tab refuses is not confirmed, so the same edit tries again", async () => {
  const savePerson = vi.fn(async (id: string, fields: PersonFields) => ({ ok: { ...person, ...fields } }));
  const statuses: (CardStatus | null)[] = [];
  const kept = [false, true];
  const saver = cardSaver({ savePerson } as unknown as PageStore, person, (s) => statuses.push(s), () => kept.shift() ?? true);
  const edit = { name: "Aina", role: "Vet", text: "", consent: true };
  saver.save(edit);
  await vi.waitFor(() => expect(statuses.at(-1)).toBe("unavailable"));
  saver.save(edit);
  await vi.waitFor(() => expect(statuses.at(-1)).toBe("saved"));
  expect(savePerson).toHaveBeenCalledTimes(2);
});
