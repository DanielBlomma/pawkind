import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test, vi } from "vitest";

import en from "../messages/en.json";
import ms from "../messages/ms.json";

// The navigation of next-intl reads the path and the query from Next.js, which a unit test does not have.
const navigation = vi.hoisted(() => ({ pathname: "/en", search: "" }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

const { AppShell } = await import("../components/AppShell");
const { HelpPage } = await import("../components/HelpPage");
const { PlaceholderPage } = await import("../components/PlaceholderPage");

afterEach(cleanup);

const messages = { en, ms };

function renderShell(locale: "en" | "ms", pathname: string, children: React.ReactNode = null, search = "") {
  navigation.pathname = pathname;
  navigation.search = search;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <AppShell>{children}</AppShell>
    </NextIntlClientProvider>,
  );
}

test("the skip link is the first link and points to the main landmark", () => {
  const { container } = renderShell("en", "/en");
  const first = container.querySelector("a");
  expect(first?.textContent).toBe("Skip to main content");
  expect(first?.getAttribute("href")).toBe("#main-content");
  expect(screen.getByRole("main").id).toBe("main-content");
  expect(screen.getByRole("banner")).toBeDefined();
  expect(screen.getByRole("contentinfo")).toBeDefined();
});

test.each([
  ["en", "Main", ["Discover", "For shelters", "For sponsors", "Settings", "Help"]],
  ["ms", "Utama", ["Teroka", "Untuk pusat perlindungan", "Untuk penaja", "Tetapan", "Bantuan"]],
] as const)("the main navigation has the five pages in %s", (locale, label, names) => {
  renderShell(locale, `/${locale}`);
  const nav = screen.getByRole("navigation", { name: label });
  const links = within(nav).getAllByRole("link");
  expect(links.map((link) => link.textContent)).toEqual(names);
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    ["", "/shelters", "/sponsors", "/settings", "/help"].map((path) => `/${locale}${path}`),
  );
});

test("only the link of the current page has aria-current", () => {
  renderShell("en", "/en/help");
  const nav = screen.getByRole("navigation", { name: "Main" });
  const current = within(nav)
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page");
  expect(current.map((link) => link.textContent)).toEqual(["Help"]);
});

test("the language links keep the current page and have their own lang", () => {
  renderShell("ms", "/ms/help");
  const nav = screen.getByRole("navigation", { name: "Bahasa" });
  const english = within(nav).getByRole("link", { name: "English" });
  const malay = within(nav).getByRole("link", { name: "Bahasa Melayu" });
  expect(english.getAttribute("href")).toBe("/en/help");
  expect(english.getAttribute("lang")).toBe("en");
  expect(english.getAttribute("aria-current")).toBeNull();
  expect(malay.getAttribute("href")).toBe("/ms/help");
  expect(malay.getAttribute("lang")).toBe("ms");
  expect(malay.getAttribute("aria-current")).toBe("page");
});

test.each([
  ["en", "/en/campaigns/milo-vaccines/donate"],
  ["ms", "/ms/campaigns/milo-vaccines/donate/review"],
] as const)("in %s, the language links keep the query of %s, so the donation amount stays", (locale, pathname) => {
  renderShell(locale, pathname, null, "amount=25.5");
  const nav = screen.getByRole("navigation", { name: messages[locale].Header.language });
  const path = pathname.slice(3);
  expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    `/en${path}?amount=25.5`,
    `/ms${path}?amount=25.5`,
  ]);
});

test.each(["en", "ms"] as const)("the help page shows a title and five sections in %s", (locale) => {
  renderShell(locale, `/${locale}/help`, <HelpPage />);
  const main = screen.getByRole("main");
  expect(within(main).getByRole("heading", { level: 1, name: messages[locale].Help.title })).toBeDefined();
  expect(within(main).getAllByRole("heading", { level: 2 })).toHaveLength(5);
  expect(within(main).getByText(messages[locale].Help.settingsText)).toBeDefined();
  expect(within(main).getByText(messages[locale].Help.moneyText)).toBeDefined();
});

test.each(["en", "ms"] as const)("a placeholder page shows its name and the placeholder text in %s", (locale) => {
  renderShell(locale, `/${locale}/sponsors`, <PlaceholderPage page="sponsors" />);
  const main = screen.getByRole("main");
  expect(within(main).getByRole("heading", { level: 1, name: messages[locale].Nav.sponsors })).toBeDefined();
  expect(within(main).getByText(messages[locale].Placeholder.text)).toBeDefined();
});
