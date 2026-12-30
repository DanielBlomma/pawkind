import { expect, type Page } from "@playwright/test";

import type { Place } from "../b197/places";
import { expectStatus, upload } from "../b197/upload";
import type { Upload } from "../b197t/realPhoto";
import { MB, ofSize } from "./files";

/** The answer of before B-218. The new answer of the request limit has a different text. */
const answer = [413, { detail: "File too large: the maximum is 5 MB" }];

/** The page sends a photo of each size between 5 MB and 6 MB, and the member sees this text each time. */
export async function expectEachRefused(page: Page, place: Place, good: Upload, text: string) {
  for (const size of [5 * MB + 1, 6 * MB - 1024, 5.5 * MB]) {
    const request = page.waitForRequest((r) => r.method() === "PUT" && r.url().endsWith("/photo"));
    expect(await upload(page, place, ofSize(good, size))).toEqual(answer);
    const length = Number(await (await request).headerValue("content-length"));
    expect(length > size && length <= 6 * MB, `the request has ${length} bytes`).toBe(true);
    await expectStatus(place, text, true);
  }
}
