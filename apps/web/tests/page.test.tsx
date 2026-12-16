import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test } from "vitest";

import { DemoPage } from "../components/DemoPage";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

afterEach(cleanup);

const messages = { en, ms };

function renderPage(locale: "en" | "ms") {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <DemoPage />
    </NextIntlClientProvider>,
  );
}

test.each([
  ["en", "Help an animal in a few steps", "Choose an amount"],
  ["ms", "Bantu haiwan dalam beberapa langkah", "Pilih jumlah"],
] as const)("the demo page shows the %s text", (locale, title, legend) => {
  renderPage(locale);

  expect(screen.getByRole("heading", { level: 1, name: title })).toBeDefined();
  expect(screen.getByRole("group", { name: legend })).toBeDefined();
  expect(screen.getByRole("radio", { name: "RM\u00a020" })).toBeDefined();
});

test("the demo story has a visible Demo label in each locale", () => {
  for (const locale of ["en", "ms"] as const) {
    const { unmount } = renderPage(locale);
    const story = screen.getByRole("heading", { level: 2, name: messages[locale].Demo.storyTitle }).closest(".pk-card") as HTMLElement;
    expect(within(story).getByText("Demo")).toBeDefined();
    unmount();
  }
});

test("each language link has its own lang and the current one has aria-current", () => {
  renderPage("ms");

  const nav = screen.getByRole("navigation", { name: "Bahasa" });
  const english = within(nav).getByRole("link", { name: "English" });
  const malay = within(nav).getByRole("link", { name: "Bahasa Melayu" });
  expect(english.getAttribute("href")).toBe("/en");
  expect(english.getAttribute("lang")).toBe("en");
  expect(english.getAttribute("aria-current")).toBeNull();
  expect(malay.getAttribute("href")).toBe("/ms");
  expect(malay.getAttribute("lang")).toBe("ms");
  expect(malay.getAttribute("aria-current")).toBe("page");
});
