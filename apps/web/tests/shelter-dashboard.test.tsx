import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { dashboardDonations } from "./shelter-donations/data";
import { demo } from "./shelter-donations/demo";
import { ShelterDashboard } from "../components/ShelterDashboard";
import { dashboardCampaigns } from "../lib/shelterDashboard";
import { messages, renderIn } from "./new-campaign/helpers";

afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the dashboard shows the demo shelter and each campaign with photo, name and status text", (locale) => {
  renderIn(locale, <ShelterDashboard {...demo} donations={dashboardDonations} />);
  const text = messages[locale].Shelter;
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.title);
  expect(screen.getByText(text.noLogin)).toBeDefined();
  expect(screen.getByText(/^Paws Haven KL, Kuala Lumpur/).textContent).toBe("Paws Haven KL, Kuala Lumpur Demo");

  const cards = screen.getAllByRole("listitem");
  expect(cards).toHaveLength(dashboardCampaigns.length);
  dashboardCampaigns.forEach((campaign, index) => {
    const card = within(cards[index]);
    expect(card.getByRole("heading", { level: 3 }).textContent).toBe(campaign.name[locale]);
    expect(card.getByText(text.status[campaign.status])).toBeDefined();
    expect(card.getByText(text.statusHint[campaign.status])).toBeDefined();
    expect(cards[index].querySelector("p.demo-label")?.textContent).toBe("Demo");
    expect(cards[index].querySelector("img")?.getAttribute("src")).toBe(campaign.animal.image);
    // A published card also has "Write update" (B-14).
    const link = card.queryByRole("link", { name: campaign.name[locale] });
    if (campaign.status === "published") {
      expect(link?.getAttribute("href")).toBe(`/${locale}/campaigns/${campaign.id}`);
      expect(link?.textContent).toBe(campaign.name[locale]);
    } else {
      expect(card.queryAllByRole("link")).toHaveLength(0);
    }
  });
});
