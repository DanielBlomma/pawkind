import { expect, type APIRequestContext, type Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { editor } from "../b180/editor";
import type { Sent } from "./sent";

/**
 * The one request with data of the campaign: the photo for the cat or dog suggestion. It has one part, and its bytes are
 * the small photo of the preview, not the photo that the shelter selected.
 */
export async function expectOnlyPhoto(page: Page, locale: Loc, sent: Sent[]) {
  const posts = sent.filter(({ name }) => !name.startsWith("GET "));
  expect(posts.map(({ name }) => name)).toEqual(["POST /api/species/suggestion"]);
  expect(posts[0].parts).toEqual(['Content-Disposition: form-data; name="file"; filename="photo.jpg"', "Content-Type: image/jpeg"]);
  const image = editor(page, locale).preview.getByRole("img");
  await expect(image).toHaveJSProperty("naturalWidth", 640);
  const small = (await image.getAttribute("src"))!.split("base64,")[1];
  expect(posts[0].file?.toString("base64")).toBe(small);
}

/** Six leaks on purpose, which the check must find: the story and the type of animal, as plain text and as Base64. */
export async function sendLeaks(request: APIRequestContext, story: string) {
  await request.get(`/en?text=${encodeURIComponent(story)}`);
  await request.post("/en/leak", { data: { story } });
  await request.get(`/en?text=${Buffer.from(story).toString("base64url")}`);
  await request.get("/en?species=cat");
  await request.get("/en?species=Y2F0");
  await request.post("/en/leak", { data: { species: "Y2F0" } });
}
