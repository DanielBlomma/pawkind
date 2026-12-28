import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

import type { Loc } from "../../b19/login";
import { stored } from "../../b22t/db";
import { queueItem } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { pdfBytes } from "../../pdfFile";
import { pictures } from "../picture";
import { moderator, queueFiles, showsOnly } from "../queue";
import { sendToReview } from "../steps";

const pdf = pdfBytes();

async function image(page: Page, type: string) {
  const data = await page.evaluate((mime) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 40, height: 30 });
    return canvas.toDataURL(mime).split(",")[1];
  }, type);
  return Buffer.from(data, "base64");
}

const cases: [string, Loc, string, string][] = [
  ["k1", "en", "vet estimate Kiki.pdf", "application/pdf"],
  ["k1-ms", "ms", "anggaran kos doktor.pdf", "application/pdf"],
  ["k2", "en", "x-ray.jpg", "image/jpeg"],
  ["k2-ms", "ms", "کوچيڠ x-ray.png", "image/png"],
];

/** B-83 criteria 1 and 2: the queue shows the evidence of an editor campaign one time. */
for (const [k, locale, name, mimeType] of cases) {
  test(`${k}: the queue shows ${name} of a new editor campaign one time`, async ({ page, browser }) => {
    await page.goto(`/${locale}`);
    const buffer = mimeType === "application/pdf" ? pdf : await image(page, mimeType);
    const file = { name, mimeType, buffer };
    const title = `Kiki ${k} ${randomUUID().slice(0, 8)}`;
    const id = await sendToReview(page, locale, file, title);
    expect(stored(id).revisions.map(([number]) => number)).toEqual([1, 2, 3]);

    const mod = await moderator(browser, locale);
    const item = queueItem(mod.page, title);
    await showsOnly(item, locale, file);
    expect(await queueFiles(mod.cookie, id)).toEqual([[name, mimeType]]);
    await pictures(mod.page, item, k);
    expect(mod.errors()).toEqual([]);
  });
}
