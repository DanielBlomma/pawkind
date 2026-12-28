import { expect } from "@playwright/test";

import { form, next, open } from "../b144t/form";
import { answers } from "../b144t/hold";
import { realModel } from "../b144t/model";
import { expectSuggested } from "../b144t/checks";
import { expectAnswers } from "../b173t/answer";
import { test } from "../consoleErrors";
import { realPhoto } from "./realPhoto";

// B-197: the new campaign form still gets its suggestion for a photo above the limit of the API, because it sends a
// small copy of the photo (640 px).
test("a cat photo of 40 megapixels gives the suggestion cat", async ({ page }) => {
  test.skip(!realModel(), "This test needs the real model files.");
  const f = form(page, "en");
  const bodies = answers(page);
  await open(f);
  const large = await realPhoto(page, "jpeg", 8000, 5000, "cat");
  const request = page.waitForRequest((r) => r.url().endsWith("/api/species/suggestion"));
  await f.photoInput.setInputFiles(large);
  // The API gives no suggestion above 4 million pixels, and the photo itself is some MB.
  expect(large.buffer.length).toBeGreaterThan(2_000_000);
  expect(Number(await (await request).headerValue("content-length"))).toBeLessThan(200_000);
  await expectAnswers(bodies, ["cat"]);
  await next(f, 2);
  await expectSuggested(f, "cat");
});
