import { fireEvent } from "@testing-library/react";

import { button, field, pdf, photo, selectFile, type, type Texts } from "./helpers";

/** Step 1 with a photo, then Continue. */
export async function photoStep(t: Texts) {
  await selectFile(t.photoLabel, photo);
  fireEvent.click(button(t.continue));
}

/** Fills all facts of step 2 with valid values. */
export async function fillFacts(t: Texts) {
  type(t.animalNameLabel, "Bobby");
  fireEvent.click(field(t.species.dog));
  type(t.careNeedLabel, "Surgery on a broken leg");
  type(t.targetLabel, "1,500");
  await selectFile(t.evidenceLabel, pdf);
}

/** Fills all steps with valid data and goes to step 3. */
export async function fillToReview(t: Texts) {
  await photoStep(t);
  await fillFacts(t);
  fireEvent.click(button(t.continue));
}
