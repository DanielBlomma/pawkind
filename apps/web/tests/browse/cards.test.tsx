import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";

afterEach(cleanup);

const renderPage = (locale: "en" | "ms") => renderIn(locale, <BrowsePage initial={campaignViews} />);

const cards = () => screen.getAllByRole("listitem");

// Testing Library makes each space in the text a normal space, also the no-break space of formatMoney.
test.each([
  ["en", "Vaccines for Milo", "Pays for Milo's first two vaccines and a health check.", "RM 120 raised of RM 500 (24%)"],
  ["ms", "Vaksin untuk Milo", "Membayar dua vaksin pertama dan pemeriksaan kesihatan untuk Milo.", "RM 120 terkumpul daripada RM 500 (24%)"],
] as const)("in %s, each campaign is a card with name, purpose, target, progress text and a Demo label", (locale, name, purpose, progress) => {
  renderPage(locale);
  expect(cards()).toHaveLength(campaigns.length);
  for (const card of cards()) {
    expect(within(card).getByText("Demo")).toBeDefined();
    expect(within(card).getByRole("heading", { level: 2 })).toBeDefined();
  }

  const card = cards()[0];
  const link = within(card).getByRole("link", { name });
  expect(link.getAttribute("href")).toBe(`/${locale}/campaigns/milo-vaccines`);
  expect(within(card).getByText(purpose)).toBeDefined();
  expect(within(card).getByText(progress)).toBeDefined();
  // The bar is not the only signal: it repeats the text and is hidden from screen readers.
  const bar = card.querySelector(".campaign-bar") as HTMLElement;
  expect(bar.getAttribute("aria-hidden")).toBe("true");
  expect((bar.firstChild as HTMLElement).style.width).toBe("24%");
});
