import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { seedDemoUpdate } from "../helpers/demoStore";
import { messages, renderIn } from "../new-campaign/helpers";
import { demo } from "../shelter-donations/demo";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const update = { campaignId: "milo-vaccines", date: "2026-12-17" };
const milo = () => screen.getAllByRole("listitem").find((item) => item.querySelector('h3 a[href$="/campaigns/milo-vaccines"]'))!;

test.each(["en", "ms"] as const)("in %s, the demo dashboard shows each sent update with its status and the reason", (locale) => {
  const t = messages[locale].Shelter;
  seedDemoUpdate({ ...update, text: "Milo waits." }, { locale: "en" });
  seedDemoUpdate({ ...update, text: "Milo is sad." }, { status: "rejected", locale: "ms", reason: "Too sad.", reasonLocale: "en" });
  renderIn(locale, <ShelterDashboard {...demo} donations={{}} />);
  const items = within(milo()).getAllByRole("listitem");
  const texts = items.map((item) => item.querySelector(".campaign-update-text")!);
  expect(texts.map((text) => text.textContent)).toEqual(["Milo is sad.", "Milo waits."]);
  expect(texts.map((text) => text.getAttribute("lang"))).toEqual(locale === "en" ? ["ms", null] : [null, "en"]);
  expect(items[0].textContent).toContain(`${t.status.rejected}`);
  expect(items[0].textContent).toContain(`${t.reasonLabel} Too sad.`);
  expect(within(items[0]).getByText("Too sad.").getAttribute("lang")).toBe(locale === "en" ? null : "en");
  expect(items[1].textContent).toContain(t.status.waiting);
  expect(within(milo()).getByRole("heading", { level: 4 }).textContent).toBe(t.updatesTitle);
});
