import { expect, test, vi } from "vitest";

import { cardSaver, type CardStatus } from "../../lib/shelterPage/cardSaver";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";
import { later } from "./later";

const person = { id: "p1", name: "Aina", role: "Nurse", text: "", photo: "/a.jpg", consent: true, demo: false, locale: null, translation: null };

/** A save that answers when the test calls its answer, with the sent fields. */
function slowSave(answers: (() => void)[]) {
  return (id: string, fields: PersonFields) => {
    const slow = later({ ok: { ...person, ...fields, id } });
    answers.push(slow.answer);
    return slow.promise;
  };
}

test("a withdrawal during a slow save, with an empty role, goes with the newest confirmed texts", async () => {
  const answers: (() => void)[] = [];
  const savePerson = vi.fn(slowSave(answers));
  const statuses: (CardStatus | null)[] = [];
  const applied: object[] = [];
  const saver = cardSaver({ savePerson } as unknown as PageStore, person, (s) => statuses.push(s), (p) => (applied.push(p), true));
  saver.save({ name: "Aina", role: "Volunteer", text: "", consent: true }); // The role save, slow.
  saver.save({ name: "Aina", role: "", text: "", consent: false }); // The role is empty, and the consent is off.
  saver.save({ name: "Aina", role: "", text: "", consent: false }); // The blur of the empty role field.
  answers[0]();
  await vi.waitFor(() => expect(savePerson).toHaveBeenCalledTimes(2));
  expect(savePerson.mock.calls[1][1]).toEqual({ name: "Aina", role: "Volunteer", text: "", consent: false });
  answers[1]();
  await vi.waitFor(() => expect(saver.busy()).toBe(false));
  // Only the id, the typed fields and their language go to the page, so a photo upload of the same time keeps its photo.
  expect(applied.at(-1)).toEqual({ id: "p1", name: "Aina", role: "Volunteer", text: "", consent: false, locale: null });
});
