import { expect, test } from "@playwright/test";

import { consoleErrors } from "../../consoleErrors";
import { apiPage } from "../../b75/shelter";
import { expectOnePlainJpeg } from "../bytes";
import { expectStatus, file, openOwnPage, shelter, t, uploadShelterPhoto } from "../edit";
import { heroShot, withoutOldPhoto } from "../proof";
import { heroPhoto, uprightColours } from "../hero";

// B-94 criterion 1: a camera JPEG with MPF (EXIF orientation 6, a blue hidden second picture) is the new shelter
// photo. The hero shows the upright first picture, and the stored file is one JPEG with no EXIF and no MPF.
test("a camera JPEG with MPF becomes the upright shelter photo", async ({ page, request }) => {
  const errors = consoleErrors(page);
  const before = (await apiPage(request, shelter)).photo;
  await openOwnPage(page);
  const answer = await uploadShelterPhoto(page, file("camera-mpf.jpg"));
  expect(answer.status(), await answer.text()).toBe(200);
  await expectStatus(page, t.saved);
  const data = await apiPage(request, shelter);
  expect(data.photo).toMatch(new RegExp(`^/shelter-pages/${shelter}/photos/`));

  const hero = page.getByRole("main").locator(".shelter-hero-photo");
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const shown = await heroPhoto(hero);
    expect(shown.url, "the new photo of the API").toMatch(new RegExp(`/photos/${data.photo?.split("/").pop()}$`));
    expect(shown.seen, "the hero photo shows").toBe(true);
    expect(shown.size, "upright: portrait").toEqual([400, 600]);
    expect(uprightColours(shown), JSON.stringify(shown)).toBe(true);
    await expectOnePlainJpeg(page, shown.url);
    await heroShot(page, "k1");
  }
  expect(withoutOldPhoto(errors(), before)).toEqual([]);
});
