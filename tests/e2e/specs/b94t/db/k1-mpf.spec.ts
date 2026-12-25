import { expect } from "@playwright/test";

import { apiPage } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import { expectOnePlainJpeg } from "../bytes";
import { expectStatus, file, openNewOwnPage, t, uploadShelterPhoto } from "../edit";
import { heroPhoto, uprightColours } from "../hero";
import { heroShot } from "../proof";

// B-94 criterion 1: a camera JPEG with MPF (EXIF orientation 6, a blue hidden second picture) is the new shelter
// photo. The hero shows the upright first picture, and the stored file is one JPEG with no EXIF and no MPF.
test("a camera JPEG with MPF becomes the upright shelter photo", async ({ page, request }) => {
  const shelter = await openNewOwnPage(page, request);
  expect((await apiPage(request, shelter)).photo).toBeNull();
  const answer = await uploadShelterPhoto(page, file("camera-mpf.jpg"));
  expect(answer.status(), await answer.text()).toBe(200);
  const id: string = (await answer.json()).id;
  await expectStatus(page, t.saved);
  expect((await apiPage(request, shelter)).photo).toMatch(new RegExp(`/photos/${id}$`));

  const hero = page.getByRole("main").locator(".shelter-hero-photo");
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const shown = await heroPhoto(hero);
    expect(shown.url, "the new photo of the PUT answer").toMatch(new RegExp(`/photos/${id}$`));
    expect(shown.seen, "the hero photo shows").toBe(true);
    expect(shown.size, "upright: portrait").toEqual([400, 600]);
    expect(uprightColours(shown), JSON.stringify(shown)).toBe(true);
    await expectOnePlainJpeg(page, shown.url);
    await heroShot(page, "k1");
  }
});
