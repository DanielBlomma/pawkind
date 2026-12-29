import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { SponsorDashboardPage } from "../../components/SponsorDashboardPage";
import { saveSponsorship } from "../../lib/sponsorship";
import { renderIn } from "../helpers/renderIn";
import { cases } from "./nameViews";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

// WCAG 3.1.2: only a name in the other language than the page has a lang.
test.each(cases)("on the $locale dashboard, the name of a campaign ($kind) has lang $lang", ({ locale, view, name, lang }) => {
  saveSponsorship("SIM-AAAA-AAAA", { campaignIds: [view.campaign.id], amount: 100 });
  renderIn(locale, <SponsorDashboardPage initial={[view]} />);
  expect(screen.getByRole("heading", { level: 2, name }).getAttribute("lang")).toBe(lang);
  expect(document.querySelectorAll("[lang]")).toHaveLength(lang ? 1 : 0);
});
