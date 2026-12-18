import { expect } from "@playwright/test";

import { test } from "./fixture";
import { motionOnPage, testAnimation } from "./motion";

test("K2: without the device choice, the Reduced motion setting stops the animations", async ({ page }) => {
  await page.goto("/en/help");
  expect(await testAnimation(page)).toEqual({ animation: "b6-spin", transition: "1s", running: 1 });
  await page.goto("/en/settings");
  await expect(page.getByRole("checkbox", { name: "Reduced motion" })).not.toBeChecked();
  await page.getByRole("checkbox", { name: "Reduced motion" }).check();
  expect(await testAnimation(page)).toEqual({ animation: "none", transition: "0s", running: 0 });
  await page.goto("/en/help");
  expect(await motionOnPage(page)).toEqual({ moving: [], animations: 0, scroll: "auto" });
});
