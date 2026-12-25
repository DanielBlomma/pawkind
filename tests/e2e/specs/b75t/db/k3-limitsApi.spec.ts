import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { apiPage } from "../../b75/shelter";
import { test } from "../../consoleErrors";

const shelter = "selangor-stray-care";
const over = [["n".repeat(81), "r", ""], ["n", "r".repeat(81), ""], ["n", "r", "x".repeat(301)], ["   ", "r", ""]];

// B-75 criterion 3: the API refuses one character more than each limit (422) and a name of only spaces, and it takes
// the most characters. The member sends the changes through the web app, as the edit mode does.
test("the API refuses each text over its limit and takes the most characters", async ({ page, request, baseURL }) => {
  const { about: before } = await apiPage(request, shelter);
  await logIn(page, makeMember(shelter));
  const headers = { Origin: baseURL ?? "" };
  const base = `/api/shelters/${shelter}/page`;
  const about = await page.request.put(`${base}/about`, { headers, data: { about: "b".repeat(1001), locale: "en" } });
  expect(about.status()).toBe(422);
  const person = (name: string, role: string, text: string) =>
    page.request.post(`${base}/team`, { headers, data: { name, role, text, locale: "en" } });
  for (const [name, role, text] of over) {
    expect((await person(name, role, text)).status(), `${name.length} ${role.length} ${text.length}`).toBe(422);
  }
  const most = await person("n".repeat(80), "r".repeat(80), "x".repeat(300));
  expect(most.status()).toBe(201);
  const removed = await page.request.delete(`${base}/team/${(await most.json()).id}`, { headers });
  expect(removed.status()).toBe(204);
  expect((await apiPage(request, shelter)).about).toBe(before);
});
