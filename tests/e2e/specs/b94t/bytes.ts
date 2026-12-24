import { expect, type Page } from "@playwright/test";

import { apiPage } from "../b75/shelter";

/** The photo URL gives one plain JPEG: SOI at the start, EOI at the end, no second SOI, no EXIF and no MPF. */
export async function expectOnePlainJpeg(page: Page, url: string) {
  const answer = await page.request.get(url);
  expect(answer.headers()["content-type"]).toBe("image/jpeg");
  const body = await answer.body();
  expect(body.subarray(0, 2).toString("hex") + body.subarray(-2).toString("hex")).toBe("ffd8ffd9");
  expect(body.indexOf(Buffer.from("ffd8ff", "hex"), 2), "one picture").toBe(-1);
  expect(body.includes("MPF\0") || body.includes("Exif\0") || body.includes("FakeCam")).toBe(false);
}

/** The photo address of the shelter and the bytes that GET gives for it. */
export async function photoOf(page: Page, shelter: string) {
  const photo = (await apiPage(page.request, shelter)).photo;
  const answer = await page.request.get(`/api${photo}`);
  expect(answer.status()).toBe(200);
  return { photo, bytes: (await answer.body()).toString("hex") };
}
