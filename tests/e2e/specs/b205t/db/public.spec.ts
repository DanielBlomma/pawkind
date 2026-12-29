import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { openEdit } from "../../b75/edit";
import { apiPage } from "../../b75/shelter";
import { addPerson } from "../../b75/team";
import { placesOf } from "../../b197/places";
import { consoleErrors } from "../../consoleErrors";
import { test } from "../members";
import { bigPhoto } from "../photo";
import { send } from "../upload";

const shelter = "selangor-stray-care";

// B-205: four large uploads come at the same time, so at least one waits. A public page answers before they are done.
test("a public page answers while an upload waits for the other uploads", async ({ members, browser, request }) => {
  test.setTimeout(120_000);
  const { name } = await apiPage(request, shelter);
  const visitor = await browser.newPage();
  const errors = consoleErrors(visitor);
  const uploads = [];
  for (const { page, id } of members) {
    await openEdit(page, `/en/shelter/${id}?edit=1`);
    await addPerson(page, "Vet", "Aina");
    const photo = await bigPhoto(page, "cat");
    for (const { input } of placesOf(page, "en")) uploads.push({ page, input, photo });
  }

  let [started, done] = [0, 0];
  for (const { page } of members) page.on("request", (sent) => (started += sent.method() === "PUT" ? 1 : 0));
  const all = uploads.map(({ page, photo, input }) => send(page, photo, input).finally(() => (done += 1)));
  await expect.poll(() => started, { intervals: [5] }).toBe(4);
  await visitor.goto(`/en/shelter/${shelter}`);
  await expectSeen(visitor.getByRole("heading", { level: 1, name }));
  expect(done, "the uploads that are done when the visitor sees the page").toBeLessThan(3);

  expect((await Promise.all(all)).map(({ status }) => status)).toEqual([200, 200, 200, 200]);
  expect(errors()).toEqual([]);
});
