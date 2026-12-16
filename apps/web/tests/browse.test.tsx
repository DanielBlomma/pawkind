import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test } from "vitest";

import { BrowsePage } from "../components/BrowsePage";
import { campaigns } from "../lib/campaigns";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

afterEach(cleanup);

const messages = { en, ms };

function renderPage(locale: "en" | "ms") {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <BrowsePage />
    </NextIntlClientProvider>,
  );
}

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

test("a fully funded campaign shows 100% and a full bar", () => {
  renderPage("en");
  const card = screen.getByRole("link", { name: "Fresh food for Coco" }).closest("li") as HTMLElement;
  expect(within(card).getByText("RM 400 raised of RM 400 (100%)")).toBeDefined();
  expect((card.querySelector(".campaign-bar-fill") as HTMLElement).style.width).toBe("100%");
});

test("the search and each filter change the list and the count in the status region", () => {
  renderPage("en");
  const status = screen.getByRole("status");
  expect(status.textContent).toBe(`${campaigns.length} campaigns found`);

  fireEvent.change(screen.getByRole("combobox", { name: "Animal" }), { target: { value: "cat" } });
  expect(cards()).toHaveLength(3);
  expect(status.textContent).toBe("3 campaigns found");

  fireEvent.change(screen.getByRole("combobox", { name: "Location" }), { target: { value: "penang" } });
  expect(status.textContent).toBe("1 campaign found");
  expect(within(cards()[0]).getByRole("link").textContent).toBe("Eye treatment for Rimau");

  fireEvent.change(screen.getByRole("combobox", { name: "Location" }), { target: { value: "" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Type of help" }), { target: { value: "sterilisation" } });
  expect(status.textContent).toBe("1 campaign found");

  fireEvent.change(screen.getByRole("combobox", { name: "Type of help" }), { target: { value: "" } });
  fireEvent.change(screen.getByRole("searchbox", { name: "Search campaigns" }), { target: { value: "milo" } });
  expect(status.textContent).toBe("1 campaign found");
});

test("with no result, the page says so, and the clear button shows all campaigns again", () => {
  renderPage("ms");
  expect(screen.queryByRole("button", { name: "Kosongkan carian dan penapis" })).toBeNull();

  fireEvent.change(screen.getByRole("searchbox", { name: "Cari kempen" }), { target: { value: "zebra" } });
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.getByRole("status").textContent).toBe("Tiada kempen dijumpai");
  expect(screen.getByText(ms.Browse.noResults)).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Kosongkan carian dan penapis" }));
  expect(cards()).toHaveLength(campaigns.length);
  expect(screen.getByRole("status").textContent).toBe(`${campaigns.length} kempen dijumpai`);
  expect(screen.getByRole("searchbox", { name: "Cari kempen" })).toBe(document.activeElement);
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
});
