import { expect, test } from "vitest";

import { discoverCounts } from "../../lib/discoverCounts";
import { apiView } from "../api-pages/apiView";

const raised = (amount: number) => ({ ...apiView, campaign: { ...apiView.campaign, raised: amount } });

test("the hero counts a campaign below, at and above its target", () => {
  expect(apiView.campaign.target).toBe(777);
  expect(discoverCounts([raised(111), raised(777), raised(900)]).open).toBe(3);
});
