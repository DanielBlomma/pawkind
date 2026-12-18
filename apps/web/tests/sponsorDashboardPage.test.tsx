import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { SponsorDashboardPage } from "../components/SponsorDashboardPage";
import { campaignViews } from "../lib/campaigns";
import { saveSponsorship } from "../lib/sponsorship";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { renderIn, text } from "./helpers/renderIn";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

// Milo gets RM 250 + RM 33.34.
function saveTwo() {
  saveSponsorship("SIM-AAAA-AAAA", { campaignIds: ["milo-vaccines", "lucky-rescue"], amount: 500 });
  saveSponsorship("SIM-BBBB-BBBB", { campaignIds: ["milo-vaccines", "oyen-sterilisation", "lucky-rescue"], amount: 100 });
}

test.each([
  { locale: "en" as const, m: en.Sponsors, rows: ["Vaccines for Milo", "Paws Haven KL", "RM 283.34", "RM 120 raised of RM 500 (24%)"] },
  { locale: "ms" as const, m: ms.Sponsors, rows: ["Vaksin untuk Milo", "Paws Haven KL", "RM 283.34", "RM 120 terkumpul daripada RM 500 (24%)"] },
])("the dashboard in $locale shows only the amount and the public progress, with the labels", ({ locale, m, rows }) => {
  saveTwo();
  renderIn(locale, <SponsorDashboardPage initial={campaignViews} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map(text)).toEqual([m.dashboardTitle]);
  expect(screen.getByText(m.simulatedLabel)).toBeDefined();
  const list = screen.getByRole("list");
  expect(list.getAttribute("aria-describedby")).toBe("sponsor-illustrative");
  expect(document.getElementById("sponsor-illustrative")?.textContent).toBe(m.illustrativeLabel);
  const items = within(list).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  // No impact claim: only the name, the shelter, the amount and the public progress of the list.
  const [name, shelter, part, progress] = rows;
  expect(text(items[0])).toBe(`${name}${shelter}${m.yourPart}${part}${m.campaignProgress}${progress}`);
});
