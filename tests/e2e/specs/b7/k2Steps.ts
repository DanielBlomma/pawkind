import { expect, type Page } from "@playwright/test";

import { allIds, expectList, search, select } from "./steps";

type RegionText = () => Promise<string | null>;

/** K2: the search changes the list, and the live region says the new count. */
export async function searchChangesTheList(page: Page, regionText: RegionText) {
  const box = search(page, "en");
  await box.fill("milo");
  await expectList(page, "en", ["milo-vaccines"]);
  expect(await regionText()).toBe("1 campaign found");

  await box.fill("  MILO  ");
  await expectList(page, "en", ["milo-vaccines"]);

  await box.fill("paws haven");
  await expectList(page, "en", ["milo-vaccines", "putih-food", "max-sterilisation"]);
  expect(await regionText()).toBe("3 campaigns found");

  await box.fill("");
  await expectList(page, "en", allIds);
}

/** K2: each filter changes the list, and the live region says the new count. */
export async function eachFilterChangesTheList(page: Page, regionText: RegionText) {
  await select(page, "en", "speciesLabel").selectOption("cat");
  await expectList(page, "en", ["milo-vaccines", "oyen-sterilisation", "rimau-eye-treatment"]);
  await select(page, "en", "speciesLabel").selectOption("");

  await select(page, "en", "locationLabel").selectOption("penang");
  await expectList(page, "en", ["coco-food", "rimau-eye-treatment"]);
  await select(page, "en", "locationLabel").selectOption("");

  await select(page, "en", "causeLabel").selectOption("sterilisation");
  await expectList(page, "en", ["oyen-sterilisation", "max-sterilisation"]);
  expect(await regionText()).toBe("2 campaigns found");
  await select(page, "en", "causeLabel").selectOption("");
}
