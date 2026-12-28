import { test as base } from "@playwright/test";

import { dropShelter } from "../../b139t/db/drop";
import { newShelter, type NewShelter } from "../../b62/signup";

/** shelter: the sign-up data of a new shelter. The end of the test removes the shelter with its rows. */
export const test = base.extend<{ shelter: NewShelter }>({
  shelter: async ({}, use) => {
    const shelter = newShelter();
    try {
      await use(shelter);
    } finally {
      dropShelter(shelter.email);
    }
  },
});
