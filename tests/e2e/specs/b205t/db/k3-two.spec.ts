import path from "node:path";

import { expect } from "@playwright/test";

import { openEdit } from "../../b75/edit";
import { apiPage, texts } from "../../b75/shelter";
import { expectOwnPhoto } from "../animal";
import { test } from "../members";
import { bigPhoto } from "../photo";
import { expectSameTime, expectStatus, send } from "../upload";

const animals = ["cat", "dog"] as const;

// B-205 criterion 3: two members upload a different photo of 25 million pixels at the same time. Each member sees the
// own photo after a reload, at the two widths.
test("two members upload a large photo at the same time, and each sees the own photo", async ({ members, request }) => {
  test.setTimeout(120_000);
  for (const { page, id } of members) {
    expect((await apiPage(request, id)).photo).toBeNull();
    await openEdit(page, `/en/shelter/${id}?edit=1`);
  }
  const photos = [await bigPhoto(members[0].page, "cat"), await bigPhoto(members[1].page, "dog")];

  const sent = await Promise.all(members.map(({ page }, i) => send(page, photos[i])));
  expect(sent.map(({ status }) => status)).toEqual([200, 200]);
  expectSameTime(sent);

  for (const [i, { page, errors }] of members.entries()) {
    await expectStatus(page, texts.en.ShelterEdit.saved);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expectOwnPhoto(page, animals[i]);
      const name = i ? "k3-second" : "k3";
      if (process.env.BEVIS_DIR) await page.screenshot({ path: path.join(process.env.BEVIS_DIR, `${name}-${width}.png`) });
    }
    expect(errors()).toEqual([]);
  }
});
