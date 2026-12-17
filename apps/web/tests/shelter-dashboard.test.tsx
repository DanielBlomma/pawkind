import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test } from "vitest";

import { ShelterDashboard } from "../components/ShelterDashboard";
import { campaigns } from "../lib/campaigns";
import { campaignStatuses, dashboardCampaigns, demoShelterId } from "../lib/shelterDashboard";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

afterEach(cleanup);

const messages = { en, ms };

function renderPage(locale: "en" | "ms") {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <ShelterDashboard />
    </NextIntlClientProvider>,
  );
}

test("the demo shelter has at least one campaign of each status", () => {
  for (const status of campaignStatuses) {
    expect(dashboardCampaigns.filter((campaign) => campaign.status === status).length, status).toBeGreaterThan(0);
  }
  expect(dashboardCampaigns.every((campaign) => campaign.animal.shelterId === demoShelterId)).toBe(true);
});

test("the published campaigns are the public campaigns of the demo shelter, and the others are not public", () => {
  const published = dashboardCampaigns.filter((campaign) => campaign.status === "published").map((campaign) => campaign.id);
  expect(published).toEqual(campaigns.filter((campaign) => campaign.shelterId === demoShelterId).map((campaign) => campaign.id));
  const publicIds = new Set(campaigns.map((campaign) => campaign.id));
  for (const campaign of dashboardCampaigns.filter((item) => item.status !== "published")) {
    expect(publicIds.has(campaign.id), campaign.id).toBe(false);
  }
});

test.each(["en", "ms"] as const)("in %s, the dashboard shows the demo shelter and each campaign with photo, name and status text", (locale) => {
  renderPage(locale);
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
    expect(card.getByText("Demo")).toBeDefined();
    expect(cards[index].querySelector("img")?.getAttribute("src")).toBe(campaign.animal.image);
    const link = card.queryByRole("link");
    if (campaign.status === "published") {
      expect(link?.getAttribute("href")).toBe(`/${locale}/campaigns/${campaign.id}`);
      expect(link?.textContent).toBe(campaign.name[locale]);
    } else {
      expect(link).toBeNull();
    }
  });
});
