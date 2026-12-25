import { writeFileSync } from "node:fs";
import path from "node:path";

import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { call, cookieOf } from "../../b32t/api";
import { seedPhoto } from "../../b174/db/photos";
import { editControls } from "../../b75/edit";
import { test } from "../../consoleErrors";
import reset from "../../donate/reset";
import { bothPages, expectSeedPhotosOnly, shelter, statuses } from "./apiPhotos";
import { expectHeroPhoto, openAt, sizes } from "./shelterPage";
import { uploadThree } from "./uploads";
import { visitorSeesSeedPhoto } from "./visitor";

// B-174 criterion 1: after the e2e reset, the public page and the member page give no URL of a removed photo file.
test("K1: after the reset, the pages give no photo URL of a removed file", async ({ page, browser, request, baseURL }) => {
  await logIn(page, makeMember(shelter));
  const headers = await cookieOf(page);
  const { paths, draft, person } = await uploadThree(request, headers, baseURL!);
  const before = await bothPages(request, headers);

  reset();

  const after = await statuses(request, headers, paths);
  expect(after).toEqual([404, 404, 404]);
  const pages = await bothPages(request, headers);
  expectSeedPhotosOnly(pages, before, person);
  expect((await call(request, `${draft}/photos`, headers)).json).toEqual([]);
  const dir = process.env.BEVIS_DIR;
  if (dir) writeFileSync(path.join(dir, "k1-api.json"), JSON.stringify({ before: paths, statuses: after, pages }));

  for (const [width, height] of sizes) {
    expect(await openAt(page, `/en/shelter/${shelter}?edit=1`, width, height)).toEqual([]);
    await expect(editControls(page).about).toBeVisible();
    await expectHeroPhoto(page, seedPhoto!);
  }
  await visitorSeesSeedPhoto(browser, "k1");
});
