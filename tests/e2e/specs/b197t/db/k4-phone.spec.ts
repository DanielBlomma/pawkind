import path from "node:path";

import { expect } from "@playwright/test";

import { consoleErrors } from "../../consoleErrors";
import { test } from "../../b197/member";
import { expectSaved, openWithPerson } from "../editor";
import { realPhoto } from "../realPhoto";
import { shownPhotos } from "../shown";

const phone = [4032, 3024];

// B-197 criterion 4: a JPEG of 12 megapixels with real detail uploads as before. The page shows it in its full size at
// the shelter photo and at a team person, also after a reload.
test("a phone photo of 4032 x 3024 saves and stays after a reload", async ({ page, own }) => {
  test.setTimeout(120_000);
  const errors = consoleErrors(page);
  await openWithPerson(page, own, "en");
  await expectSaved(page, "en", await realPhoto(page, "jpeg", 800, 600, "cat"));
  const old = await shownPhotos(page);
  const photo = await realPhoto(page, "jpeg", phone[0], phone[1]);
  expect(photo.buffer.length, "the size of a usual phone photo").toBeGreaterThan(2_000_000);
  await expectSaved(page, "en", photo);
  const saved = await shownPhotos(page);
  expect(saved.map(({ size }) => size)).toEqual([phone, phone]);
  for (const at of [0, 1]) expect(saved[at].path).not.toBe(old[at].path);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    expect(await shownPhotos(page)).toEqual(saved);
    const dir = process.env.BEVIS_DIR;
    if (dir) await page.screenshot({ path: path.join(dir, `k4-${width}.png`), fullPage: true });
  }
  expect(errors()).toEqual([]);
});
