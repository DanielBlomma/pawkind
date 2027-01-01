import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { failFirstSave } from "./flow";
import { addressId, tabData, unsavedKey } from "./tab";
import { typed } from "./words";

const uuid = /^[0-9a-f-]{36}$/;

/** The tab keeps exactly this data. The data table of docs/task-scripts.md names it: change the two together. */
for (const locale of locales) {
  test(`${locale}: the tab keeps only the data that the data table names`, async ({ page }) => {
    await failFirstSave(page, locale);
    const id = addressId(page);
    expect(id).toMatch(uuid);
    const edits = { ...typed[locale], count: 3 };
    expect(await tabData(page)).toStrictEqual({
      [`pawkind-draft-copy-${id}`]: { parts: typed[locale], edits, locale },
      [unsavedKey]: {
        campaign: {
          id, factsLocale: locale, animalName: "Seroja", species: "cat", age: "7 minggu", careNeed: "Jahitan telinga kiri", target: 41735.5,
          evidenceName: "vet.pdf", evidenceType: "application/pdf",
          photo: expect.stringMatching(/^data:image\/jpeg;base64,/), photoSha256: expect.stringMatching(/^[0-9a-f]{64}$/),
        },
        edits,
        locale,
      },
    });
  });
}
