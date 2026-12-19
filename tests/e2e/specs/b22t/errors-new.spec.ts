import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { facts, loggedInMember, makeCampaign } from "./flow";
import { dropTrigger, failInserts } from "./trigger";

const t = texts.en;

/** B-22: Save as draft in step 3 when the API does not answer in 5 s: a clear error, and step 3 keeps the facts. */
test("Save as draft when the API does not answer: the error, and the facts stay", async ({ page }) => {
  test.setTimeout(60_000);
  const main = page.getByRole("main");
  await loggedInMember(page);
  const animal = `Kiki${randomUUID().slice(0, 8)}`;
  const name = `b22t_${randomUUID().replaceAll("-", "")}`;
  failInserts(name, "animals", `NEW.name = '${animal}'`, 7);
  try {
    await makeCampaign(page, "en", { ...facts, name: animal });
    await expect(main.getByText(t.OwnCampaign.unavailable)).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL("/en/shelters/new?dashboard=own");
    await expect(main.getByText(animal)).toBeVisible();
    await expect(main.getByText(facts.care)).toBeVisible();
  } finally {
    dropTrigger(name, "animals");
  }
  await main.getByRole("button", { name: t.NewCampaign.save }).click();
  await expect(page).toHaveURL(/\/en\/shelters\/drafts\/kiki[^/?]*\?dashboard=own$/);
});
