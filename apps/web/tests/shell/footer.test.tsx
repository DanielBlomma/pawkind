import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { renderShell } from "./renderShell";

afterEach(cleanup);

test.each([
  ["en", "Footer", [["Help", "/en/help"], ["Settings", "/en/settings"], ["Bahasa Melayu", "/ms/help"]]],
  ["ms", "Kaki halaman", [["Bantuan", "/ms/help"], ["Tetapan", "/ms/settings"], ["English", "/en/help"]]],
] as const)("in %s, the footer has the copyright, the notice, and Help, Settings and the other language", (locale, label, links) => {
  renderShell(locale, `/${locale}/help`);
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getAllByRole("paragraph").map((p) => p.textContent)).toHaveLength(2);
  const nav = within(footer).getByRole("navigation", { name: label });
  const found = within(nav).getAllByRole("link");
  expect(found.map((link) => [link.textContent, link.getAttribute("href")])).toEqual(links);
});

test("the footer text is the artifact text in en", () => {
  renderShell("en", "/en");
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getByText("© 2026 PawKind · AI for animal welfare")).toBeDefined();
  expect(within(footer).getByText("PawKind is a demo. All payments are simulated. No real money moves.")).toBeDefined();
  expect(within(footer).queryByText(/happy ending/)).toBeNull();
});
