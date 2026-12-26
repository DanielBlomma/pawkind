import { expect } from "@playwright/test";

import { pictures } from "../../b75t/proof";
import { withDonations } from "../../b190t/donations";
import { ratioOf } from "../../b190t/ratio";
import { themedViews } from "../../b190t/shelter";
import { test } from "../../consoleErrors";
import { cases, expectCases } from "./cases";

const amounts = Object.fromEntries(cases.map(({ id, amount }) => [id, amount]));

// B-200 edge cases: a very low percent, 100 %, and more than the target. The donations of the test go away again.
test("the map card bars at 1 %, 100 % and 150 % show the correct value and stay inside the bar", async ({ page, request }) => {
  test.slow();
  const ratios = () => Promise.all(cases.map(({ id }) => ratioOf(request, id)));
  expect(await ratios()).toEqual(cases.map(({ before }) => before));
  await withDonations(amounts, async () => {
    for (const view of themedViews) await expectCases(page, request, view);
    await pictures(page, "edges", page.locator("#map .map-card"));
  });
  expect(await ratios()).toEqual(cases.map(({ before }) => before));
});
