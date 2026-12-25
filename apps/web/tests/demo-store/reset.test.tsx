import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { addDemoUpdate } from "../../lib/demo/demoActions";
import { addDemoCampaign } from "../../lib/demo/demoCampaigns";
import { demoKey } from "../../lib/demo/demoStore";
import { bobby } from "../draft-editor/helpers";
import { messages, renderIn } from "../new-campaign/helpers";
import { demo } from "../shelter-donations/demo";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const update = { campaignId: "milo-vaccines", date: "2026-12-17" };

test.each(["en", "ms"] as const)("in %s, Reset demo removes all demo data and shows the start state", (locale) => {
  const t = messages[locale].Shelter;
  addDemoCampaign(bobby);
  addDemoUpdate({ ...update, text: "Milo waits." });
  renderIn(locale, <ShelterDashboard {...demo} donations={{}} />);
  const before = screen.getAllByRole("listitem").length;
  expect(screen.getByText(t.resetHint)).toBeTruthy();
  act(() => fireEvent.click(screen.getByRole("button", { name: t.reset })));
  expect(localStorage.getItem(demoKey)).toBeNull();
  expect(screen.getByRole("status").textContent).toBe(t.resetDone);
  expect(screen.queryByText("Milo waits.")).toBeNull();
  expect(screen.queryByText(messages[locale].NewCampaign.campaignName.replace("{animal}", "Bobby"))).toBeNull();
  expect(screen.getAllByRole("listitem").length).toBe(before - 2);
});
