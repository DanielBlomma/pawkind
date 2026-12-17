import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test } from "vitest";

import { ShelterDashboard } from "../components/ShelterDashboard";
import { campaigns } from "../lib/campaigns";
import { formatMoney } from "../lib/money";
import { dashboardCampaigns } from "../lib/shelterDashboard";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { cells, expectedRows, sum } from "./b14-rows";

afterEach(cleanup);

const messages = { en, ms };
// B-14 K3: a published card lists its demo donations and the raised amount as text. No control can change it.
test.each(["en", "ms"] as const)("in %s, each published card lists its demo donations and the raised amount", (locale) => {
  render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <ShelterDashboard />
    </NextIntlClientProvider>,
  );
  const text = messages[locale].Shelter;
  const cards = screen.getAllByRole("listitem");
  expect(document.querySelectorAll("main input, li input, li select, li textarea, li button, li [contenteditable]")).toHaveLength(0);
  for (const [index, item] of dashboardCampaigns.entries()) {
    const table = cards[index].querySelector("table");
    const campaign = campaigns.find((candidate) => candidate.id === item.id);
    expect(Boolean(table), item.id).toBe(item.status === "published");
    if (!table || !campaign) continue;
    expect(table.querySelector("caption")?.textContent).toBe(text.donationsTitle);
    expect(cells(table.querySelectorAll("tbody tr"))).toEqual(expectedRows(campaign, locale));
    expect(cells(table.querySelectorAll("tfoot tr"))).toEqual([[text.raised, formatMoney(sum(campaign), locale)]]);
    expect(cards[index].textContent).toContain(text.raisedHint);
  }
  expect(text.donationsTitle).toMatch(/demo/i);
});
