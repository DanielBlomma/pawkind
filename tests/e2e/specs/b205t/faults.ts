import type { Page } from "@playwright/test";

import { texts } from "../b75/shelter";
import { bigPhoto } from "./photo";

const t = texts.en.ShelterEdit;

/** The large photo without its end: the API finds the fault only when it decodes the pixels. */
async function broken(page: Page) {
  const photo = await bigPhoto(page, "cat");
  return { ...photo, buffer: photo.buffer.subarray(0, Math.floor(photo.buffer.length * 0.9)) };
}

/** The photos that the API refuses, with the status and the text that the member sees. */
export const faults = [
  { name: "a broken photo", make: broken, status: 422, text: t.photoRefused },
  { name: "a photo with too many pixels", make: (page: Page) => bigPhoto(page, "cat", 5001, 5000), status: 413, text: t.photoPixels },
];
