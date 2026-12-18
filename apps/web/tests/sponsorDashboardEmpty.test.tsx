import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { SponsorDashboardPage } from "../components/SponsorDashboardPage";
import { campaignViews } from "../lib/campaigns";
import en from "../messages/en.json";
import { renderIn } from "./helpers/renderIn";

afterEach(cleanup);

test("without a sponsorship in the tab, the dashboard says so and links to the discovery page", () => {
  sessionStorage.clear();
  renderIn("en", <SponsorDashboardPage initial={campaignViews} />);
  expect(screen.getByText(en.Sponsors.dashboardEmpty)).toBeDefined();
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.getByRole("link", { name: en.Sponsors.findCampaigns }).getAttribute("href")).toBe("/en/sponsors");
});
