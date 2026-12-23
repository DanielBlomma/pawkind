import { expect } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { logIn } from "../b19/login";
import { test } from "../consoleErrors";
import { changeCalls, notAPhoto, photoCalls } from "./changes";
import { editControls } from "./edit";
import { apiPage } from "./shelter";

// B-75 criterion 4: another shelter cannot change the page, also not through the forward route of the web app.
test("a member of another shelter sees no edit controls, and the web route refuses each change", async ({ page, request, baseURL }) => {
  const before = await apiPage(request, "island-animal-rescue");
  await logIn(page, makeMember("selangor-stray-care"));
  await page.goto("/en/shelter/island-animal-rescue?edit=1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(before.name);
  await expect(editControls(page).any).toHaveCount(0);

  // The session of the other shelter, from a page of the web app (the same Origin), so the API decides.
  const headers = { Origin: baseURL ?? "" };
  const person = before.team[0].id;
  for (const [method, path, data] of changeCalls("island-animal-rescue", person)) {
    const answer = await page.request.fetch(path, { method, headers, data });
    expect(answer.status(), `${method} ${path}`).toBe(403);
  }
  for (const path of photoCalls("island-animal-rescue", person)) {
    const answer = await page.request.put(path, { headers, multipart: notAPhoto });
    expect(answer.status(), path).toBe(403);
  }
  expect(await apiPage(request, "island-animal-rescue")).toEqual(before);
});
