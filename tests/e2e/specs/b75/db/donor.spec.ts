import { expect, request as requests } from "@playwright/test";
import { randomUUID } from "node:crypto";

import { test } from "../../consoleErrors";
import { logInDonor } from "../../donate/b119/account";
import { password } from "../../donate/b119/donor";
import { editControls } from "../edit";
import { api } from "../shelter";

// B-75: a donor sees no edit controls, also not on the edit paths of a shelter and of the demo.
test("a donor sees the public page with no edit controls", async ({ page }) => {
  const email = `e2e-donor-${randomUUID()}@example.org`;
  const own = await requests.newContext();
  expect((await own.post(`${api}/auth/donor-signup`, { data: { email, password } })).status()).toBe(201);
  await own.dispose();
  await logInDonor(page, email);
  for (const path of ["/en/shelter/paws-haven-kl?edit=demo", "/en/shelter/paws-haven-kl?edit=1"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText("Paws Haven KL");
    await expect(editControls(page).any).toHaveCount(0);
  }
});
