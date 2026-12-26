import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { expectWidth } from "../../b190t/bar";
import { expectInside } from "../../b190t/inside";
import type { themedViews } from "../../b190t/shelter";
import { barOf, openDiscover, selectShelter } from "../card";
import { colours } from "../colours";

/** 1 %, 100 % and 150 % of the target after a donation. The seed has 0 %, 24 % and 70 % for these campaigns. */
export const cases = [
  { id: "putih-food", before: 0, amount: 6, after: 0.01 },
  { id: "milo-vaccines", before: 0.24, amount: 380, after: 1 },
  { id: "max-sterilisation", before: 0.7, amount: 240, after: 1.5 },
];

/** The bar of each case has the width of its new amount, and no part of it is outside the bar. */
export async function expectCases(page: Page, request: APIRequestContext, view: (typeof themedViews)[number]) {
  await openDiscover(page, view);
  const campaigns = await selectShelter(page, request, "paws-haven-kl");
  for (const { id, after } of cases) {
    const campaign = campaigns.find((one) => one.id === id)!;
    expect(campaign.raised / campaign.target, id).toBe(after);
    const bar = await barOf(page, view.locale, campaign);
    expectWidth(bar, after, colours[view.theme]);
    expectInside(bar, colours[view.theme]);
  }
}
