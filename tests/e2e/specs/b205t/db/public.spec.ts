import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { openEdit } from "../../b75/edit";
import { apiPage } from "../../b75/shelter";
import { addPerson } from "../../b75/team";
import { makePhoto } from "../../b197/photos";
import { consoleErrors } from "../../consoleErrors";
import { test } from "../members";
import { send, shelterPlace } from "../upload";

const shelter = "selangor-stray-care";

// B-205: four uploads of the largest PNG come at the same time, and each takes a second or more. A public page shows
// while two or more are not done: the API cleans one, and the others wait.
test("a public page answers while an upload waits for the other uploads", async ({ members, browser, request }) => {
  test.setTimeout(120_000);
  const { name } = await apiPage(request, shelter);
  const visitor = await browser.newPage();
  const errors = consoleErrors(visitor);
  const uploads = [];
  for (const { page, id } of members) {
    await openEdit(page, `/en/shelter/${id}?edit=1`);
    const person = { input: (await addPerson(page, "Vet", "Aina")).locator('input[type="file"]'), path: /\/team\/[^/]+\/photo$/ };
    const photo = await makePhoto(page, "png", 7000, 5000);
    uploads.push({ page, photo, place: shelterPlace(page) }, { page, photo, place: person });
  }

  let [started, done] = [0, 0];
  for (const { page } of members) page.on("request", (sent) => (started += sent.method() === "PUT" ? 1 : 0));
  const all = uploads.map(({ page, photo, place }) => send(page, photo, place).finally(() => (done += 1)));
  await expect.poll(() => started, { intervals: [5] }).toBe(4);
  await visitor.goto(`/en/shelter/${shelter}`);
  await expectSeen(visitor.getByRole("heading", { level: 1, name }));
  expect(done, "the uploads that are done when the visitor sees the page").toBeLessThan(3);

  expect((await Promise.all(all)).map(({ status }) => status)).toEqual([200, 200, 200, 200]);
  expect(errors()).toEqual([]);
});
