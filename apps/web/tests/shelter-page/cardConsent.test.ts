import { expect, test, vi } from "vitest";

import { cardSaver, type CardOutcome } from "../../lib/shelterPage/cardSaver";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";

const person = { id: "p1", name: "Aina", role: "Vet", text: "", photo: "/a.jpg", consent: true, demo: false };

test("a saved person can be hidden while the typed role is empty: the saved fields go with no consent", async () => {
  const savePerson = vi.fn(async (id: string, fields: PersonFields) => ({ ok: { ...person, ...fields, photo: "/old.jpg" } }));
  const outcomes: CardOutcome[] = [];
  const saver = cardSaver({ savePerson } as unknown as PageStore, person, (outcome) => outcomes.push(outcome));
  saver.consent({ name: "Aina", role: "", text: "", consent: true }, false);
  await vi.waitFor(() => expect(outcomes.at(-1)?.status).toBe("saved"));
  expect(savePerson).toHaveBeenCalledWith("p1", { name: "Aina", role: "Vet", text: "", consent: false });
  // The answer gives only the id and the typed fields, so a photo upload of the same time keeps its photo.
  expect(outcomes.at(-1)?.person).toEqual({ id: "p1", name: "Aina", role: "Vet", text: "", consent: false });
});
