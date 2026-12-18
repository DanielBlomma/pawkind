import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { dashboardDonations } from "../shelter-donations/data";
import { ShelterDashboard } from "../../components/ShelterDashboard";
import { dashboardCampaigns } from "../../lib/shelterDashboard";
import { description, messages, renderIn } from "../new-campaign/helpers";
import { demo } from "../shelter-donations/demo";

afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, only a published card has Write update, described by the campaign name", (locale) => {
  renderIn(locale, <ShelterDashboard {...demo} donations={dashboardDonations} />);
  const t = messages[locale].Shelter;
  const links = screen.getAllByRole("link", { name: t.writeUpdate });
  const published = dashboardCampaigns.filter((campaign) => campaign.status === "published");
  expect(published.length).toBeGreaterThan(0);
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    published.map((campaign) => `/${locale}/campaigns/${campaign.id}/update`),
  );
  expect(links.map((link) => description(link))).toEqual(published.map((campaign) => campaign.name[locale]));
});
