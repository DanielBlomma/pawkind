import { writeFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { sql } from "../../b28/db";
import { test } from "../../b139t/db/fixture";
import { newDraft } from "../../b139t/db/member";
import { moderatorApproves } from "../../b139t/db/publish";
import { bothSizes, expectInFreePart, photoArea, progressText, titleLines } from "../box";
import { make } from "../make";
import { serveModules } from "../modules";
import { near, pixels } from "../pixels";
import { inReview } from "./inReview";

const orange = [192, 128, 64];

/** B-143 criteria 2 and 3: only an approved campaign has images, with its uploaded photo. */
test("only an approved campaign has images: not a draft, in review or rejected", async ({ page, moderator }, info) => {
  test.setTimeout(120_000);
  // A page of its own, because the browser logs a console error for each 404.
  const maker = await page.context().newPage();
  await serveModules(maker);
  await maker.goto("/ms/help");
  const id = await newDraft(page);
  const none = async () => {
    for (const size of bothSizes) expect((await make(maker, id, size, "ms")).result).toBe("not-found");
  };
  await none();
  await inReview(page, id);
  await none();
  await moderatorApproves(id, moderator);

  await page.goto(`/ms/campaigns/${id}`);
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  for (const size of bothSizes) {
    const made = await make(maker, id, size, "ms");
    writeFileSync(info.outputPath(`shelter-${size}.jpg`), Buffer.from(made.bytes!));
    const { y } = photoArea[size];
    const { colors } = await pixels(page, made, [[10, y + 10], [1070, y + 300]]);
    colors.forEach((color) => expect(near(color, orange), `the photo: ${color}`).toBe(true));
    expect(titleLines(made).join(" ")).toBe(title);
    await expect(page.locator(".campaign-progress-text").first()).toHaveText(progressText(made));
    expectInFreePart(made, size);
  }
  sql("UPDATE campaigns SET status = 'rejected' WHERE slug = :slug", { slug: id });
  await none();
});
