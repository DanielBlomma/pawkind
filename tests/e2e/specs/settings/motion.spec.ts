import { expect, test } from "@playwright/test";

import { pages } from "../pages";
import { testAnimation } from "./motion";

test("without reduced motion, the test element moves", async ({ page }) => {
  await page.goto("/en/help");
  expect(await testAnimation(page)).toEqual({ animation: "pk-test-spin", transition: "1s", running: 1 });
});

test("the reduced motion setting stops each animation and transition", async ({ page }) => {
  await page.goto("/en/settings");
  await page.getByRole("checkbox", { name: "Reduced motion" }).check();
  await page.goto("/en/help");
  expect(await testAnimation(page)).toEqual({ animation: "none", transition: "0s", running: 0 });
});

test.describe("a device with prefers-reduced-motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the app shows no animation", async ({ page }) => {
    for (const path of pages) {
      await page.goto(`/en${path}`);
      expect(await testAnimation(page), path).toEqual({ animation: "none", transition: "0s", running: 0 });
    }
  });
});
