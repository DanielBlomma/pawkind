import { expect, test } from "@playwright/test";

import { apiPage } from "../../b75/shelter";
import { consoleErrors } from "../../consoleErrors";
import { expectStatus, file, openOwnPage, shelter, t, uploadShelterPhoto } from "../edit";
import { heroShot, withoutOldPhoto } from "../proof";
import { refusedFiles } from "../refused";

// B-94 criterion 2: a GIF, a GIF with a JPEG name and type, a TIFF and an SVG are still refused with a clear error, and
// the shelter photo does not change. Then a JPEG, a PNG and a WebP still upload. The console has only the 4 refusals.
test("wrong file types are refused, and JPEG, PNG and WebP still upload", async ({ page, request }) => {
  const errors = consoleErrors(page);
  const before = (await apiPage(request, shelter)).photo;
  await openOwnPage(page);
  for (const [upload, status, detail] of refusedFiles()) {
    const answer = await uploadShelterPhoto(page, upload);
    expect([answer.status(), await answer.json()]).toEqual([status, detail]);
    await expectStatus(page, t.photoRefused);
    expect((await apiPage(request, shelter)).photo).toBe(before);
  }
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expectStatus(page, t.photoRefused);
    await heroShot(page, "k2");
  }
  for (const name of ["photo.jpg", "photo.png", "photo.webp"]) {
    const old = (await apiPage(request, shelter)).photo;
    const answer = await uploadShelterPhoto(page, file(name));
    expect(answer.status(), name).toBe(200);
    await expectStatus(page, t.saved);
    expect((await apiPage(request, shelter)).photo).not.toBe(old);
  }
  expect(withoutOldPhoto(errors(), before).map((e) => /status of (\d+) .*\/page\/photo$/.exec(e)?.[1])).toEqual(["415", "415", "415", "422"]);
});
