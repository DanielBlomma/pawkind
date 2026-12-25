import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectClear, expectSuggested } from "../b144t/checks";
import { form, next, open, photo, type Kind } from "../b144t/form";
import { answers, settle } from "../b144t/hold";
import { realModel } from "../b144t/model";
import { expectAnswers } from "./answer";

/** B-173 edge cases with the real model: a car after a cat clears the suggestion, and a cat after a car gets it. */
const sequences: [string, Kind | null][][] = [
  [
    ["cat.jpg", "cat"],
    ["car.jpg", null],
  ],
  [
    ["car.jpg", null],
    ["cat.jpg", "cat"],
  ],
];

for (const locale of locales) {
  for (const sequence of sequences) {
    const names = sequence.map(([file]) => file).join(" then ");
    test(`B173 edge ${locale}: ${names}, the form shows the answer of the last photo`, async ({ page }) => {
      test.skip(!realModel(), "This test needs the real model files.");
      const f = form(page, locale);
      const bodies = answers(page);
      await open(f);
      for (const [index, [file, kind]] of sequence.entries()) {
        if (index > 0) await f.main.getByRole("button", { name: f.t.back }).click();
        await f.photoInput.setInputFiles(photo(file));
        await expectAnswers(bodies, sequence.slice(0, index + 1).map(([, k]) => k));
        await next(f, 2);
        await settle(page);
        await (kind ? expectSuggested(f, kind) : expectClear(f));
      }
    });
  }
}
