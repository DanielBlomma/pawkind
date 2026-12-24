import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { dashboardCampaigns } from "../../lib/shelterDashboard";
import { bobby } from "../draft-editor/helpers";
import { demo } from "../shelter-donations/demo";
import { renderIn } from "../new-campaign/helpers";
import { kits } from "./kits";

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "RM 1,500" };
beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test("on the demo dashboard, only a published campaign has the Share kit: not a Draft, In review or a campaign of the tab", () => {
  saveNewCampaign({ ...bobby, status: "published", parts }, demo.dashboard.draftsKey);
  saveNewCampaign(bobby, demo.dashboard.draftsKey);
  renderIn("en", <ShelterDashboard {...demo} donations={{}} />);
  const seed = dashboardCampaigns.map((campaign) => [campaign.name.en, campaign.status === "published"]);
  expect(kits()).toEqual([["Campaign for Bobby", false], ["Help Bobby", false], ...seed]);
  expect(seed.slice(0, 2)).toEqual([["Skin treatment for Tompok", false], ["Dental care for Gebu", false]]);
  expect(seed.filter(([, published]) => published).length).toBeGreaterThan(0);
});
