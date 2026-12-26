import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { pictures } from "../../b75t/proof";
import { expectWidth } from "../bar";
import { withDonations } from "../donations";
import { expectInside } from "../inside";
import { ratioOf } from "../ratio";
import { barOf, colours, openShelter, themedViews } from "../shelter";

// B-190 edge cases: 1 %, 100 % and 150 % of the target. The seed has 24 %, 70 % and 0 % for these campaigns.
const cases = [
  { id: "putih-food", before: 0, amount: 6, after: 0.01 },
  { id: "milo-vaccines", before: 0.24, amount: 380, after: 1 },
  { id: "max-sterilisation", before: 0.7, amount: 240, after: 1.5 },
];
const amounts = Object.fromEntries(cases.map(({ id, amount }) => [id, amount]));

test("the bars at 1 %, 100 % and 150 % show the correct value and stay inside the bar", async ({ page, request }) => {
  test.slow();
  const ratios = () => Promise.all(cases.map(({ id }) => ratioOf(request, id)));
  expect(await ratios()).toEqual(cases.map(({ before }) => before));
  await withDonations(amounts, async () => {
    expect(await ratios()).toEqual(cases.map(({ after }) => after));
    for (const view of themedViews) {
      await openShelter(page, view);
      for (const { id, after } of cases) {
        await test.step(`/${view.locale} ${view.theme} at ${view.width}: ${id}`, async () => {
          const bar = await barOf(page, id, after);
          expectWidth(bar, after, colours[view.theme]);
          expectInside(bar, colours[view.theme]);
        });
      }
    }
    await openShelter(page, { locale: "en", theme: "default", width: 1280 });
    await pictures(page, "edges", page.locator("#campaigns .browse-list"));
  });
  expect(await ratios()).toEqual(cases.map(({ before }) => before));
});
