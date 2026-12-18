import { expect, test } from "vitest";

import { campaignViews } from "../../lib/campaigns";
import { recommend } from "../../lib/sponsorRanking";
import { ids, view } from "./rankingViews";

test("a campaign that matches no rule is not recommended, and the maximum is 3", () => {
  expect(ids([view("a", "food", 500, false)], "medical", null)).toEqual([]);
  expect(recommend(campaignViews, { cause: "", amount: null })).toHaveLength(3);
});

test("the same input gives the same ranking each time, in each sequence of the list", () => {
  const input = { cause: "medical", amount: 400 } as const;
  const first = recommend(campaignViews, input);
  expect(recommend(campaignViews, input)).toEqual(first);
  expect(recommend([...campaignViews].reverse(), input)).toEqual(first);
  expect(first.map(({ view: { campaign } }) => campaign.id)).toEqual(["milo-vaccines", "rimau-eye-treatment", "bella-leg-surgery"]);
});

test("the remaining need is in whole sen, so an equal amount matches and an equal need goes to the id", () => {
  const need = (id: string, target: number, raised: number) => {
    const base = view(id, "food", 0, false);
    return { ...base, campaign: { ...base.campaign, target, raised } };
  };
  expect(ids([need("a", 1000, 899.9)], "", 100.1)).toEqual(["a:amount"]);
  expect(ids([need("z", 2000, 1899.9), need("a", 1000, 899.9)], "", 100.1)).toEqual(["a:amount", "z:amount"]);
});
