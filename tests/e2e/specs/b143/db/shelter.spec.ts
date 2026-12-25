import { writeFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { sql } from "../../b28/db";
import { approveAsFood } from "../../b66/moderator";
import { test } from "../../b66/restore";
import { draftWithTitle, send } from "../../b66/steps";
import { bothSizes, expectInFreePart, photoArea, progressText, titleLines } from "../box";
import { make } from "../make";
import { serveModules } from "../modules";
import { near, pixels } from "../pixels";

const orange = [192, 128, 64];

/** B-143 criteria 2 and 3: only an approved campaign has images, with its uploaded photo. */
test("only an approved campaign has images: no draft, none in review and no rejected one", async ({ page, browser }, info) => {
  test.setTimeout(180_000);
  // A page of its own, because the browser logs a console error for each 404.
  const maker = await page.context().newPage();
  await serveModules(maker);
  await maker.goto("/en/help");
  const title = `Kiki b143 ${Date.now()}`;
  const id = await draftWithTitle(page, "en", title);
  const none = async () => {
    for (const size of bothSizes) expect((await make(maker, id, size, "en")).result).toBe("not-found");
  };
  await none();
  await send(page, "en", title, id);
  await none();
  await approveAsFood(browser, "en", title, async () => {});

  for (const size of bothSizes) {
    const made = await make(maker, id, size, "en");
    expect(made.result).toBe("image");
    writeFileSync(info.outputPath(`shelter-${size}.jpg`), Buffer.from(made.bytes!));
    const { colors } = await pixels(page, made, [[10, photoArea[size].y + 10], [1070, photoArea[size].y + 300]]);
    colors.forEach((color) => expect(near(color, orange), `the photo: ${color}`).toBe(true));
    expect(titleLines(made).join(" ")).toBe(title);
    expect(progressText(made)).toMatch(/^RM 0 raised of RM /);
    expectInFreePart(made, size);
  }
  sql("UPDATE campaigns SET status = 'rejected' WHERE slug = :slug", { slug: id });
  await none();
});
