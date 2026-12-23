import { expect, test, vi } from "vitest";

import { cardSaver, type CardStatus } from "../../lib/shelterPage/cardSaver";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";

const person = { id: "p1", name: "Aina", role: "Vet", text: "", photo: null, consent: false, demo: false };
const fields: PersonFields = { name: "Aina", role: "Vet", text: "", consent: false };

test("a save during a slow POST waits, then goes as one PUT with the newest fields and the id of the POST", async () => {
  let answer: (value: { ok: typeof person }) => void = () => {};
  const addPerson = vi.fn(() => new Promise<{ ok: typeof person }>((resolve) => (answer = resolve)));
  const savePerson = vi.fn(async (id: string, sent: PersonFields) => ({ ok: { ...person, id, ...sent } }));
  const store = { addPerson, savePerson } as unknown as PageStore;
  const outcomes: (CardStatus | null)[] = [];
  const saver = cardSaver(store, null, (outcome) => outcomes.push(outcome), () => true);

  saver.save(fields); // The blur of the name field.
  saver.save({ ...fields, consent: true }); // The click on the checkbox, before the POST answers.
  saver.save({ ...fields, consent: true, text: "Newest" });
  expect(addPerson).toHaveBeenCalledTimes(1);
  expect(savePerson).not.toHaveBeenCalled();
  answer({ ok: person });
  await vi.waitFor(() => expect(outcomes.at(-1)).toBe("saved"));
  await vi.waitFor(() => expect(saver.busy()).toBe(false));

  expect(addPerson).toHaveBeenCalledTimes(1);
  expect(savePerson).toHaveBeenCalledTimes(1);
  expect(savePerson).toHaveBeenCalledWith("p1", { ...fields, consent: true, text: "Newest" });
  expect(saver.id()).toBe("p1");
});
