import { expect } from "@playwright/test";

import { test } from "../../b197/member";
import { realPhoto } from "../../b197t/realPhoto";
import { cookieOf } from "../../b22t/api";
import { apiURL, read } from "../../b156t/web";
import { newDraft, sendDirect } from "../direct";
import { largestPdf, largestPhoto, MB, ofSize } from "../files";
import { expectSameBytes } from "../look";

const tooLarge = { status: 413, body: { detail: "File too large: the maximum is 5 MB" } };

// B-218 criteria 3 and 4, straight to the API.
test("the API saves files of one byte less than 5 MB, and gives them again", async ({ page, own }) => {
  const draft = await newDraft(page, own);
  const [photo, pdf] = [await largestPhoto(page), largestPdf()];
  const cookie = await cookieOf(page.context());

  const made = await sendDirect(page, "POST", `${draft}/photos`, photo);
  expect(made.status).toBe(201);
  const kept = await read(`${apiURL}${draft}/photos/${made.body.id}`, cookie);
  expect(kept.status).toBe(200);
  await expectSameBytes(page, "image/jpeg", kept.bytes, photo);

  expect(await sendDirect(page, "PUT", `${draft}/evidence`, pdf)).toEqual({ status: 204, body: null });
  const file = await read(`${apiURL}${draft}/evidence`, cookie);
  expect([file.status, file.bytes.equals(pdf.buffer)]).toEqual([200, true]);
});

test("the API gives the file answer for a file between 5 MB and 6 MB", async ({ page, own }) => {
  const draft = await newDraft(page, own);
  const small = await realPhoto(page, "jpeg", 1200, 900);
  for (const size of [5 * MB + 1, 5.5 * MB, 6 * MB - 1024]) {
    const photo = ofSize(small, size);
    expect(await sendDirect(page, "PUT", `/shelters/${own}/page/photo`, photo)).toEqual(tooLarge);
    expect(await sendDirect(page, "POST", `${draft}/photos`, photo)).toEqual(tooLarge);
    expect(await sendDirect(page, "PUT", `${draft}/evidence`, photo)).toEqual(tooLarge);
  }
});
