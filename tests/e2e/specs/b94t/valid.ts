import { expect, type Page } from "@playwright/test";

import { apiPage } from "../b75/shelter";
import { expectStatus, file, t, uploadShelterPhoto } from "./edit";

const TYPES = { "photo.jpg": "image/jpeg", "photo.png": "image/png", "photo.webp": "image/webp" };

/** A JPEG, a PNG and a WebP each give a new photo id; the public photo is that photo, with its content type. */
export async function expectValidUploads(page: Page, shelter: string) {
  for (const [name, type] of Object.entries(TYPES)) {
    const old = (await apiPage(page.request, shelter)).photo;
    const answer = await uploadShelterPhoto(page, file(name));
    expect(answer.status(), name).toBe(200);
    await expectStatus(page, t.saved);
    const id: string = (await answer.json()).id;
    expect(old, name).not.toMatch(new RegExp(`/photos/${id}$`));
    const photo = (await apiPage(page.request, shelter)).photo;
    expect(photo, name).toMatch(new RegExp(`/photos/${id}$`));
    const read = await page.request.get(`/api${photo}`);
    expect([read.status(), read.headers()["content-type"]], name).toEqual([200, type]);
  }
}
