import { expect } from "@playwright/test";

import { pdf } from "../b12t";
import { expectSeen } from "../b122t/see";
import type { Form, Kind } from "./form";

/** The type is the suggestion: the radio is checked and the line shows. */
export async function expectSuggested(f: Form, kind: Kind) {
  await expect(f.radio(kind)).toBeChecked();
  await expect(f.radio(kind === "cat" ? "dog" : "cat")).not.toBeChecked();
  await expectSeen(f.hint);
  await expect(f.group).toHaveAccessibleDescription(f.t.speciesSuggested);
}

/** No type, no line and no announcement. */
export async function expectClear(f: Form) {
  await expect(f.radio("cat")).not.toBeChecked();
  await expect(f.radio("dog")).not.toBeChecked();
  await expect(f.hint).toHaveCount(0);
  await expect(f.live).toHaveText("");
  await expect(f.main.getByRole("alert")).toHaveCount(0);
}

/** Step 2 without the type: the name, the care need, the target and the evidence. */
export async function fillRest(f: Form, name: string) {
  await f.main.getByLabel(f.t.animalNameLabel).fill(name);
  await f.main.getByLabel(f.t.careNeedLabel).fill("Vet check");
  await f.main.getByLabel(f.t.targetLabel).fill("500");
  await f.main.getByLabel(f.t.evidenceLabel).setInputFiles(pdf);
}
