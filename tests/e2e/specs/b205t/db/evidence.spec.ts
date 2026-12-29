import { expect } from "@playwright/test";

import { call, cookieOf } from "../../b22t/api";
import { apiFile } from "../../b156/api";
import { expectAnimal } from "../animal";
import { newDraft, put } from "../draft";
import { test } from "../members";
import { bigPhoto } from "../photo";

// B-205: a campaign photo and an evidence image share the limit of one photo at a time, and the two files are correct.
test("a campaign photo and an evidence image at the same time are saved correctly", async ({ members }) => {
  test.setTimeout(120_000);
  const [one, two] = members;
  const [first, second] = [await newDraft(one), await newDraft(two)];
  const [cat, dog] = [await bigPhoto(one.page, "cat"), await bigPhoto(two.page, "dog")];

  const sent = await Promise.all([put(one.page, `${first}/photos`, "POST", cat), put(two.page, `${second}/evidence`, "PUT", dog)]);
  expect(sent.map(({ status }) => status)).toEqual([201, 204]);
  expect(Math.max(sent[0].start, sent[1].start)).toBeLessThan(Math.min(sent[0].end, sent[1].end));

  const photos = (await call(await cookieOf(one.page.context()), `${first.slice(4)}/photos`)).body;
  expect(photos).toHaveLength(1);
  await expectAnimal(one.page, `${first}/photos/${photos[0].id}`, "cat");
  // The web app does not show the file to the member, so the test reads it from the API.
  const { type, bytes } = await apiFile(two.page, second.split("/")[5]);
  await expectAnimal(two.page, `data:${type};base64,${bytes.toString("base64")}`, "dog");
  for (const { errors } of members) expect(errors()).toEqual([]);
});
