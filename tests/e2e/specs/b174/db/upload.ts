import { readFileSync } from "node:fs";

import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../../b75/shelter";

const jpeg = new URL("../../../../../apps/web/public/photos/shelters/paws-haven-kl.jpg", import.meta.url).pathname;

/** Uploads a JPEG to a photo path of a shelter page in the API. */
export async function upload(request: APIRequestContext, headers: object, path: string) {
  const file = { name: "photo.jpg", mimeType: "image/jpeg", buffer: readFileSync(jpeg) };
  const answer = await request.put(`${api}${path}`, { headers: { ...headers }, multipart: { file } });
  expect(answer.status(), path).toBe(200);
}
