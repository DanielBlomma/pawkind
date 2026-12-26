import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { decideDemo } from "../../lib/demo/demoActions";
import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { dashboardCampaigns } from "../../lib/shelterDashboard";
import { bobby } from "../draft-editor/helpers";
import { demo } from "../shelter-donations/demo";
import { renderIn } from "../new-campaign/helpers";
import { kits } from "./kits";

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "RM 1,500" };
beforeEach(() => localStorage.clear());
afterEach(cleanup);

test("on the demo dashboard, only a published seed campaign has the Share kit: not a Draft, In review or a demo campaign", async () => {
  const published = await saveDemoCampaign(bobby, undefined, "en");
  await sendDemoCampaign(published, parts, "en");
  await decideDemo("campaigns", published.id, { status: "published" });
  await saveDemoCampaign(bobby, undefined, "en");
  renderIn("en", <ShelterDashboard {...demo} donations={{}} />);
  const seed = dashboardCampaigns.map((campaign) => [campaign.name.en, campaign.status === "published"]);
  expect(kits()).toEqual([["Campaign for Bobby", false], ["Help Bobby", false], ...seed]);
  expect(seed.slice(0, 2)).toEqual([["Skin treatment for Tompok", false], ["Dental care for Gebu", false]]);
  expect(seed.filter(([, published]) => published).length).toBeGreaterThan(0);
});
