import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { firstCards, seeAll } from "./seeAll";

afterEach(cleanup);

const cards = () => screen.getAllByRole("listitem");

// The no-break space of formatMoney becomes a normal space in the compare.
test.each([
  ["en", "Vaccines for Milo", "Pays for Milo's first two vaccines and a health check.", "RM 120 of RM 500", "Medical care · Cat · Kuala Lumpur"],
  ["ms", "Vaksin untuk Milo", "Membayar dua vaksin pertama dan pemeriksaan kesihatan untuk Milo.", "RM 120 daripada RM 500", "Rawatan perubatan · Kucing · Kuala Lumpur"],
] as const)("in %s, each campaign is a card with name, purpose, target, progress text and a Demo label", (locale, name, purpose, progress, meta) => {
  renderIn(locale, <BrowsePage initial={campaignViews} />);
  expect(cards()).toHaveLength(firstCards);
  seeAll();
  expect(cards()).toHaveLength(campaigns.length);
  for (const card of cards()) {
    expect(within(card).getByText("Demo")).toBeDefined();
    expect(within(card).getByRole("heading", { level: 3 })).toBeDefined();
  }

  const card = cards()[0];
  const link = within(card).getByRole("link", { name });
  expect(link.getAttribute("href")).toBe(`/${locale}/campaigns/milo-vaccines`);
  expect(within(card).getByText(meta)).toBeDefined();
  expect(within(card).getByText(purpose)).toBeDefined();
  expect(card.querySelector(".card-amount")?.textContent?.replace(/\s/g, " ")).toBe(`${progress}24%`);
  // The bar is not the only signal: it repeats the text and is hidden from screen readers.
  const bar = card.querySelector(".card-bar") as HTMLElement;
  expect(bar.getAttribute("aria-hidden")).toBe("true");
  expect((bar.firstChild as HTMLElement).style.width).toBe("24%");
});
