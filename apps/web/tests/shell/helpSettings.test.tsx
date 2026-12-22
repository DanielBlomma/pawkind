import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderShell } from "./renderShell";

const { HelpPage } = await import("../../components/HelpPage");

afterEach(cleanup);

const messages = { en, ms };

// Fixed words, not read from the message file: the old wrong place and the true place of the Settings link.
const words = {
  en: { menu: "in the menu", place: "bottom of each page", footer: "footer" },
  ms: { menu: "dalam menu", place: "bahagian bawah setiap halaman", footer: "kaki halaman" },
};

test.each(["en", "ms"] as const)("in %s, Help says that the Settings link is in the footer, as on the page", (locale) => {
  renderShell(locale, `/${locale}/help`, <HelpPage />);
  const { Help, Nav } = messages[locale];
  const heading = within(screen.getByRole("main")).getByRole("heading", { level: 2, name: Help.settingsTitle });
  const text = heading.nextElementSibling?.textContent ?? "";
  expect(text).not.toContain(words[locale].menu);
  expect(text).toContain(words[locale].place);
  expect(text).toContain(words[locale].footer);
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getByRole("link", { name: Nav.settings })).toBeDefined();
  expect(within(screen.getByRole("banner")).queryByRole("link", { name: Nav.settings })).toBeNull();
});
