import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { dashboardCampaigns } from "../../lib/shelterDashboard";
import { messages, renderIn } from "../new-campaign/helpers";

afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, only a published card has Write update, with the campaign in its name", (locale) => {
  renderIn(locale, <ShelterDashboard />);
  const t = messages[locale].Shelter;
  const links = screen.getAllByRole("link", { name: new RegExp(`^${t.writeUpdate}: `) });
  const published = dashboardCampaigns.filter((campaign) => campaign.status === "published");
  expect(published.length).toBeGreaterThan(0);
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    published.map((campaign) => `/${locale}/campaigns/${campaign.id}/update`),
  );
  expect(links.map((link) => link.textContent)).toEqual(published.map(() => t.writeUpdate));
  expect(links.map((link) => link.getAttribute("aria-label"))).toEqual(
    published.map((campaign) => `${t.writeUpdate}: ${campaign.name[locale]}`),
  );
});
