import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ShelterDashboard } from "../components/ShelterDashboard";
import { formatMoney } from "../lib/money";
import { cells, dashboardDonations, published } from "./shelter-donations/data";
import { messages, renderIn } from "./new-campaign/helpers";
import { demo } from "./shelter-donations/demo";

afterEach(cleanup);

const rows = {
  en: [["18 December 2026Simulated", "RM\u00a01,007.50"], ["12 December 2026Demo", "RM\u00a050"]],
  ms: [["18 Disember 2026Simulasi", "RM\u00a01,007.50"], ["12 Disember 2026Demo", "RM\u00a050"]],
};

// B-52: a published card lists the donations of the API, newest first, each marked Demo or Simulated, and the raised
// amount of the API as text. No control can change it.
test.each(["en", "ms"] as const)("in %s, each published card lists the API donations and the raised amount", (locale) => {
  renderIn(locale, <ShelterDashboard {...demo} donations={dashboardDonations} />);
  const text = messages[locale].Shelter;
  expect(text.donationsTitle).not.toMatch(/demo/i);
  expect(document.querySelectorAll("li input, li select, li textarea, li button, li [contenteditable]")).toHaveLength(0);
  expect(screen.queryByRole("status")).toBeNull();
  const tables = [...document.querySelectorAll("li table")];
  expect(tables).toHaveLength(published.length);
  for (const [index, table] of tables.entries()) {
    expect(table.querySelector("caption")?.textContent).toBe(text.donationsTitle);
    expect(cells(table.querySelectorAll("thead tr"))).toEqual([[text.donationDate, text.donationAmount]]);
    const empty = index === 0;
    expect(cells(table.querySelectorAll("tbody tr"))).toEqual(empty ? [[text.noDonations]] : rows[locale]);
    expect(cells(table.querySelectorAll("tfoot tr"))).toEqual([[text.raised, formatMoney(empty ? 0 : 1057.5, locale)]]);
    expect(table.closest("li")?.textContent).toContain(text.raisedHint);
  }
});
