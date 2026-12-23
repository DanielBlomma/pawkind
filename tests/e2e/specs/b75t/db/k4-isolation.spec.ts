import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { sessionOf } from "../../b26/db/tester/records";
import { editControls } from "../../b75/edit";
import { api, apiPage, texts } from "../../b75/shelter";
import { test } from "../../consoleErrors";
import { pictures } from "../proof";
import { pageCalls } from "./k4-calls";

const a = "island-animal-rescue";
const b = "selangor-stray-care";
const all = (status: number) => Object.fromEntries(["GET page", "GET photo", "PUT about", "PUT photo", "POST team", "PUT person", "PUT person photo", "DELETE person"].map((k) => [k, status]));

// B-75 criterion 4: a member of shelter B sees no edit controls on the page of shelter A, and the API refuses each
// read and change of the member page of A with 403 (no session: 401). The page of A stays the same.
test("a member of another shelter cannot read or change the member page of shelter A", async ({ page, request }) => {
  const before = await apiPage(request, a);
  const person = before.team[0].id;
  const member = makeMember(b);
  await logIn(page, member);
  await expect(page.getByRole("link", { name: texts.en.Shelter.editPage })).toHaveAttribute("href", `/en/shelter/${b}?edit=1`);
  await page.goto(`/en/shelter/${a}?edit=1`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(before.name);
  await expect(editControls(page).any).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(0);
  await pictures(page, "k4");

  expect(await pageCalls(request, a, person, await sessionOf(member))).toEqual(all(403));
  expect(await pageCalls(request, a, person, {})).toEqual(all(401));
  expect(await apiPage(request, a)).toEqual(before);
  // The control: a member of shelter A reads the member page of A.
  expect((await request.get(`${api}/shelters/${a}/page`, { headers: await sessionOf(makeMember(a)) })).status()).toBe(200);
});
