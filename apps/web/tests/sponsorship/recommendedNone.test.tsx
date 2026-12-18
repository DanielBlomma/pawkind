import { screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { campaignViews, checkboxes, renderIn, sponsorOpportunities } from "./helpers";
import { resetEachTest } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");

resetEachTest();

const section = () => screen.getByRole("region", { name: "Recommended for you" });

test("when no campaign matches a rule, the section tells how to get recommendations, and the full list stays", () => {
  const unverified = campaignViews.map((view) => ({ ...view, campaign: { ...view.campaign, verified: false } }));
  renderIn("en", <SponsorDiscoveryPage initial={unverified} />);
  expect(within(section()).queryAllByRole("listitem")).toEqual([]);
  expect(within(section()).getByText(/^No campaign matches a rule now\./)).toBeDefined();
  expect(checkboxes()).toHaveLength(sponsorOpportunities.length);
});
