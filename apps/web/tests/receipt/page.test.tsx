import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DonateReceiptPage } from "../../components/DonateReceiptPage";
import { findCampaignView } from "../../lib/campaigns";
import { saveReceipt } from "../../lib/saveReceipt";
import { renderIn, text } from "../helpers/renderIn";
import { pageCases } from "./page-cases";

const milo = findCampaignView("milo-vaccines")!;
const ref = "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80";
beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each(pageCases)("in $locale, the receipt shows the rows, Simulated, the next steps and the way back", (c) => {
  saveReceipt(ref, { campaignId: "milo-vaccines", amount: 20 }, new Date(2026, 11, 16));
  renderIn(c.locale, <DonateReceiptPage view={milo} reference={ref} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([c.title]);
  expect(within(document.querySelector<HTMLElement>(".donate-notice")!).getByText(c.label)).toBeDefined();
  expect(screen.getByText(c.intro)).toBeDefined();
  const cells = [...document.querySelectorAll(".donate-summary dt, .donate-summary dd")].map(text);
  expect(cells).toEqual(c.rows.map((cell) => (cell === "REF" ? ref : cell)));
  const follow = screen.getByRole("button", { name: c.follow });
  expect(screen.getByRole("link", { name: c.sponsor }).getAttribute("href")).toBe(`/${c.locale}/campaigns/milo-vaccines/sponsor`);
  const hrefs = c.links.map((name) => screen.getByRole("link", { name }).getAttribute("href"));
  expect(hrefs).toEqual([`/${c.locale}/campaigns/milo-vaccines`, `/${c.locale}`]);
  // jsdom has no Web Share API, so Share gives Copy link. The donor account part ends with its button (B-119).
  const buttons = [follow, ...[c.copy, c.account].map((name) => screen.getByRole("button", { name }))];
  expect(screen.getAllByRole("button")).toEqual(buttons);
});
