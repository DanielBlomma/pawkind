import { expect, test } from "@playwright/test";

import { apiPage } from "../../b75/shelter";
import { consoleErrors } from "../../consoleErrors";
import { photoOf } from "../bytes";
import { expectStatus, file, openNewOwnPage, t, uploadShelterPhoto } from "../edit";
import { heroShot } from "../proof";
import { refusedFiles } from "../refused";

// B-94 criterion 2: a GIF, a GIF with a JPEG name and type, a TIFF and an SVG are still refused with a clear error, and
// the shelter photo (address and bytes) does not change. Then a JPEG, a PNG and a WebP still upload.
test("wrong file types are refused, and JPEG, PNG and WebP still upload", async ({ page, request }) => {
  const errors = consoleErrors(page);
  const shelter = await openNewOwnPage(page, request);
  expect((await uploadShelterPhoto(page, file("photo.jpg"))).status()).toBe(200);
  await expectStatus(page, t.saved);
  const before = await photoOf(page, shelter);
  for (const [upload, status, detail] of refusedFiles()) {
    const answer = await uploadShelterPhoto(page, upload);
    expect([answer.status(), await answer.json()]).toEqual([status, detail]);
    await expectStatus(page, t.photoRefused);
    expect(await photoOf(page, shelter)).toEqual(before);
  }
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expectStatus(page, t.photoRefused);
    await heroShot(page, "k2");
  }
  for (const name of ["photo.jpg", "photo.png", "photo.webp"]) {
    const answer = await uploadShelterPhoto(page, file(name));
    expect(answer.status(), name).toBe(200);
    await expectStatus(page, t.saved);
    expect((await apiPage(request, shelter)).photo).toMatch(new RegExp(`/photos/${(await answer.json()).id}$`));
  }
  const refused = errors().map((e) => /^Failed to load .* status of (\d+) .*\/page\/photo$/.exec(e)?.[1]);
  expect(refused, errors().join("\n")).toEqual(["415", "415", "415", "422"]);
});
