import { expect, type APIRequestContext } from "@playwright/test";

// A PNG of 1 x 1 pixel.
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/** B-66: a campaign goes to the moderator only with a photo (the seed shelter has its place). Uploads one. */
export async function addPhoto(request: APIRequestContext, url: string, headers: object) {
  const file = { name: "comot.png", mimeType: "image/png", buffer: Buffer.from(PNG, "base64") };
  const answer = await request.post(`${url}/photos`, { headers: { ...headers }, multipart: { file } });
  expect(answer.status()).toBe(201);
}
