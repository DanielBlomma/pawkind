import { readFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectClear, expectSuggested } from "../b144t/checks";
import { form, next, open } from "../b144t/form";
import { answers, settle } from "../b144t/hold";
import { realModel } from "../b144t/model";

type Answer = { status: number; body: { suggestion: { species: string } | null } };

const local = (name: string) => ({
  name,
  mimeType: "image/jpeg",
  buffer: readFileSync(new URL(`./photos/${name}`, import.meta.url)),
});

/**
 * B-173 edge case: a small cat and a partly hidden cat (photos/README.md). The gate can refuse them, but the form must
 * never select Dog. The answer is Cat with the line, or no type.
 */
for (const file of ["small-cat.jpg", "hidden-cat.jpg"]) {
  test(`B173 edge en: ${file} gives Cat or no type, never Dog`, async ({ page }) => {
    test.skip(!realModel(), "This test needs the real model files.");
    const f = form(page, "en");
    const bodies = answers(page);
    await open(f);
    await f.photoInput.setInputFiles(local(file));
    await expect.poll(() => bodies.length).toBe(1);
    const { status, body } = bodies[0] as Answer;
    const kind = body.suggestion?.species ?? null;
    test.info().annotations.push({ type: "answer", description: `${file}: ${status} ${kind}` });
    expect([status, ["cat", null].includes(kind)]).toEqual([200, true]);
    await next(f, 2);
    await settle(page);
    await (kind ? expectSuggested(f, "cat") : expectClear(f));
  });
}
