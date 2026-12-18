import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { dashboardCampaigns } from "../../lib/shelterDashboard";
import { messages, renderIn } from "../new-campaign/helpers";
import { published } from "./data";
import { demo } from "./demo";

afterEach(cleanup);

// B-52: when the API does not answer, the dashboard shows the error and Try again, like Discover, and no amount.
test.each(["en", "ms"] as const)("in %s, with no API data the dashboard shows the error and no donation", (locale) => {
  renderIn(locale, <ShelterDashboard {...demo} donations={null} />);
  expect(screen.getByRole("status").textContent).toBe(messages[locale].Shelter.donationsError);
  const retry = screen.getByRole("link", { name: messages[locale].Browse.tryAgain });
  expect(retry.getAttribute("href")).toBe(`/${locale}/shelters/demo`);
  expect(document.querySelectorAll("table")).toHaveLength(0);
  expect(document.body.textContent).not.toMatch(/RM\s*\d/);
  // The campaigns and "Write update" stay.
  const cards = screen.getAllByRole("listitem");
  expect(cards).toHaveLength(dashboardCampaigns.length);
  const updates = cards.flatMap((card) => within(card).queryAllByRole("link", { name: messages[locale].Shelter.writeUpdate }));
  expect(updates).toHaveLength(published.length);
});
