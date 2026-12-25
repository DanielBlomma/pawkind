import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { call, cookieOf, newDraft, own } from "../../b32t/api";
import { apiPage } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import reset from "../../donate/reset";
import { failedLoads } from "./load";
import { seedPhoto, shelter, statuses, storedPhotos } from "./photos";
import { upload } from "./upload";

// B-174: the e2e reset removes the media folder, so it also removes the rows of the photos in it. Then the next run
// opens the shelter page with the seed photo and gets no 404 for a photo of the run of before.
test("B-174: after the e2e reset, no page gives a photo URL of a removed file", async ({ page, request }) => {
  await logIn(page, makeMember(shelter));
  const headers = await cookieOf(page);
  const person = (await apiPage(request, shelter)).team[0].id;
  await upload(request, headers, `/shelters/${shelter}/page/photo`);
  await upload(request, headers, `/shelters/${shelter}/page/team/${person}/photo`);
  const draft = own(await newDraft(request, headers, "Needs an eye check.", "letter.pdf"));
  const uploaded = await storedPhotos(request, headers);
  expect(uploaded).toHaveLength(4);
  expect(await statuses(request, headers, uploaded)).toEqual([200, 200, 200, 200]);
  expect((await call(request, `${draft}/photos`, headers)).json).toHaveLength(1);

  reset();

  expect(await statuses(request, headers, uploaded)).toEqual([404, 404, 404, 404]);
  expect(await storedPhotos(request, headers)).toEqual([]);
  const after = await apiPage(request, shelter);
  expect(after.photo).toBe(seedPhoto);
  expect(after.team.find((p) => p.id === person)?.photo).toBeNull();
  expect((await call(request, `${draft}/photos`, headers)).json).toEqual([]);

  // Criterion 2: the shelter page of the next run loads each file.
  expect(await failedLoads(page, shelter)).toEqual([]);
});
