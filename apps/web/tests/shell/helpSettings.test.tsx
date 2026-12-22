import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderShell } from "./renderShell";

const { HelpPage } = await import("../../components/HelpPage");

afterEach(cleanup);

const messages = { en, ms };

// Fixed words, not read from the message file: the old wrong place and the full first sentence with the true place.
const words = {
  en: { menu: "in the menu", first: "The Settings link is at the bottom of each page, in the footer." },
  ms: { menu: "dalam menu", first: "Pautan Tetapan ada di bahagian bawah setiap halaman, dalam kaki halaman." },
};

test.each(["en", "ms"] as const)("in %s, Help says that the Settings link is in the footer, as on the page", (locale) => {
  renderShell(locale, `/${locale}/help`, <HelpPage />);
  const { Help, Nav } = messages[locale];
  const heading = within(screen.getByRole("main")).getByRole("heading", { level: 2, name: Help.settingsTitle });
  const text = heading.nextElementSibling?.textContent ?? "";
  expect(text).not.toContain(words[locale].menu);
  expect(text.split(/(?<=\.) /)[0]).toBe(words[locale].first);
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getByRole("link", { name: Nav.settings })).toBeDefined();
  const banner = screen.getByRole("banner");
  expect(within(banner).queryByRole("link", { name: Nav.settings })).toBeNull();
  const paths = within(banner).queryAllByRole("link").map((link) => link.getAttribute("href"));
  expect(paths).not.toContain(`/${locale}/settings`);
});
