import { readFileSync } from "node:fs";
import path from "node:path";

import { expect } from "@playwright/test";

import { demoDir, drawings } from "./b42/drawings";
import { outsidePixels } from "./b42/outside";
import { test } from "./consoleErrors";

/** The tester proof of B-42: each demo drawing shows in full, in the files and in the app. */

test.describe("K1: each demo drawing stays fully inside its viewBox", () => {
  test("the demo folder has the cat, the dog and the rabbit", () => {
    expect(drawings).toEqual(["cat.svg", "dog.svg", "rabbit.svg"]);
  });

  for (const name of drawings) {
    test(`${name}: Chromium draws no pixel outside the viewBox`, async ({ page }) => {
      const result = await page.evaluate(outsidePixels, readFileSync(path.join(demoDir, name), "utf8"));
      expect(result.drawn, `${name} draws pixels`).toBe(true);
      expect(result, `${name}: pixels outside the viewBox ${result.viewBox.join(" ")}`).toMatchObject({ outside: 0 });
    });
  }
});
