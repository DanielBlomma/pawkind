import { expect, test, vi } from "vitest";

import { cardSaver, type CardStatus } from "../../lib/shelterPage/cardSaver";
import type { PageStore, PersonFields } from "../../lib/shelterPage/store";

const fields: PersonFields = { name: "Aina", role: "Vet", text: "", consent: false };

test("no save without a name and a role, and an error keeps the card for the next save", async () => {
  const addPerson = vi.fn(async () => ({ error: "unavailable" as const }));
  const outcomes: (CardStatus | null)[] = [];
  const saver = cardSaver({ addPerson } as unknown as PageStore, null, (outcome) => outcomes.push(outcome), () => true);
  saver.save({ ...fields, role: " " });
  await vi.waitFor(() => expect(outcomes.at(-1)).toBe("needName"));
  expect(addPerson).not.toHaveBeenCalled();
  saver.save(fields);
  await vi.waitFor(() => expect(outcomes.at(-1)).toBe("unavailable"));
  expect(saver.id()).toBe("");
});
