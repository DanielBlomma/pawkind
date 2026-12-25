import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { addDemoUpdate, decideDemo } from "../../lib/demo/demoActions";
import { messages, renderIn } from "../new-campaign/helpers";
import { demo } from "../shelter-donations/demo";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const update = { campaignId: "milo-vaccines", date: "2026-12-17" };
const milo = () => screen.getAllByRole("listitem").find((item) => item.querySelector('h3 a[href$="/campaigns/milo-vaccines"]'))!;

test.each(["en", "ms"] as const)("in %s, the demo dashboard shows each sent update with its status and the reason", (locale) => {
  const t = messages[locale].Shelter;
  addDemoUpdate({ ...update, text: "Milo waits." });
  decideDemo("updates", addDemoUpdate({ ...update, text: "Milo is sad." }).id, { status: "rejected", reason: "Too sad." });
  renderIn(locale, <ShelterDashboard {...demo} donations={{}} />);
  const items = within(milo()).getAllByRole("listitem");
  expect(items.map((item) => item.querySelector(".campaign-update-text")?.textContent)).toEqual(["Milo is sad.", "Milo waits."]);
  expect(items[0].textContent).toContain(t.status.rejected);
  expect(items[0].textContent).toContain(t.rejectedReason.replace("{reason}", "Too sad."));
  expect(items[1].textContent).toContain(t.status.waiting);
  expect(within(milo()).getByRole("heading", { level: 4 }).textContent).toBe(t.updatesTitle);
});
