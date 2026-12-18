import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SponsorDashboardPage } from "../../components/SponsorDashboardPage";
import { saveSponsorship } from "../../lib/sponsorship";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn, text } from "../helpers/renderIn";
import { apiList, miloProgress } from "./apiList";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("../browse/searchMock")).searchMock }));
beforeEach(() => {
  sessionStorage.clear();
  saveSponsorship("SIM-AAAA-AAAA", { campaignIds: ["milo-vaccines"], amount: 100 });
});
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the progress on the dashboard comes from the API list", (locale) => {
  renderIn(locale, <SponsorDashboardPage initial={apiList} />);
  expect(text(screen.getByRole("listitem"))).toContain(miloProgress[locale]);
});

test.each([
  ["en", en],
  ["ms", ms],
] as const)("in %s, without the API the dashboard shows the status and Try again of Discover", async (locale, m) => {
  renderIn(locale, <SponsorDashboardPage initial={null} />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(m.Sponsors.dashboardTitle);
  expect(screen.getByText(m.Browse.loadError).getAttribute("role")).toBe("status");
  expect(screen.queryByRole("list")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: m.Browse.tryAgain }));
  await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(1));
});
