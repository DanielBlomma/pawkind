import { expect } from "@playwright/test";

import { test } from "../../b205t/members";
import { bigPhoto } from "../../b205t/photo";
import { expectOwnPhoto } from "../../b205t/same";
import { expectStatus, send } from "../../b205t/upload";
import { openEdit } from "../../b75/edit";
import { apiPage, texts } from "../../b75/shelter";
import { almost5MB, fill } from "../files";

/** B-226 criterion 3: a photo of almost 5 MB goes through the web app, and the member sees it after a reload. */
test("a photo of almost 5 MB is saved", async ({ members, request }) => {
  test.setTimeout(120_000);
  const [{ page, id, errors }] = members;
  expect((await apiPage(request, id)).photo).toBeNull();
  await openEdit(page, `/en/shelter/${id}?edit=1`);
  const [cat, dog] = [await bigPhoto(page, "cat"), await bigPhoto(page, "dog")];
  const large = { ...cat, buffer: fill(cat.buffer) };
  expect(large.buffer.length).toBe(almost5MB);

  expect((await send(page, large)).status).toBe(200);
  await expectStatus(page, texts.en.ShelterEdit.saved);
  await expectOwnPhoto(page, cat, dog);
  expect(errors()).toEqual([]);
});
