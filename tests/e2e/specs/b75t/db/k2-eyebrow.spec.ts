import { expect } from "@playwright/test";

import { setPlace, shelterIn } from "../../b75/db/place";
import { locales } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import { eyebrow } from "../eyebrow";

// B-75 criterion 2 and the artifact (#2748): the page of a shelter in Sabah has its place and coordinates, and the
// page of a shelter with no place has only "Shelter". The test removes the place again.
test("the eyebrow has the coordinates of Sabah, and no coordinates with no place", async ({ page, request }) => {
  const added = [await shelterIn(request, "sabah"), await shelterIn(request, "")];
  try {
    for (const locale of locales) {
      for (const [i, place] of ["sabah", null].entries()) {
        await page.goto(`/${locale}/shelter/${added[i].id}`);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(added[i].name);
        await expect(page.getByRole("main").locator(".shelter-eyebrow")).toHaveText(eyebrow(locale, place));
      }
    }
  } finally {
    setPlace(added[0].id, "");
  }
});
