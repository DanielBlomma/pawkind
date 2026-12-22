import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderShell } from "./renderShell";

const { HelpPage } = await import("../../components/HelpPage");
const { PlaceholderPage } = await import("../../components/PlaceholderPage");

afterEach(cleanup);

const messages = { en, ms };

test("the skip link is the first link and points to the main landmark", () => {
  const { container } = renderShell("en", "/en");
  const first = container.querySelector("a");
  expect(first?.textContent).toBe("Skip to main content");
  expect(first?.getAttribute("href")).toBe("#main-content");
  expect(screen.getByRole("main").id).toBe("main-content");
  expect(screen.getByRole("banner")).toBeDefined();
  expect(screen.getByRole("contentinfo")).toBeDefined();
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
