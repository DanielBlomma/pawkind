import { expect } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { logIn } from "../b19/login";
import { test } from "../consoleErrors";

// A CSRF guard: the forward route sends a change to the API only from a page of the web app.
test("the web route refuses a change from another origin before the API", async ({ page }) => {
  await logIn(page, makeMember("island-animal-rescue"));
  const answer = await page.request.put("/api/shelters/island-animal-rescue/page/about", {
    headers: { Origin: "https://attacker.example" },
    data: { about: "Cross-site change." },
  });
  expect(answer.status()).toBe(403);
  expect(await answer.json()).toEqual({ detail: "Wrong origin" });
});
