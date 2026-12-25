import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { CampaignUpdates } from "../../components/CampaignUpdates";
import { addDemoUpdate, decideDemo } from "../../lib/demo/demoActions";
import { renderIn } from "../new-campaign/helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const fixture = [{ key: "2026-12-10", date: "2026-12-10", text: "Fixture update" }];
const update = { campaignId: "milo-vaccines", date: "2026-12-17" };
const texts = () => screen.getAllByRole("listitem").map((item) => item.querySelector("p")?.textContent);

test("without published updates, the page shows only the fixture updates", () => {
  renderIn("en", <CampaignUpdates campaignId="milo-vaccines" fixture={fixture} />);
  expect(texts()).toEqual(["Fixture update"]);
});

test("the campaign page shows a demo update only after the demo moderator publishes it, also when it is open", () => {
  const waits = addDemoUpdate({ ...update, text: "Waits" });
  const refused = addDemoUpdate({ ...update, text: "Refused" });
  decideDemo("updates", refused.id, { status: "rejected", reason: "No" });
  renderIn("en", <CampaignUpdates campaignId="milo-vaccines" fixture={fixture} />);
  expect(texts()).toEqual(["Fixture update"]);
  act(() => decideDemo("updates", waits.id, { status: "published" }));
  expect(texts()).toEqual(["Waits", "Fixture update"]);
});
