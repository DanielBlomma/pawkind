import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { renderShell } from "./renderShell";

afterEach(cleanup);

const linksOf = (label: string) => within(screen.getByRole("navigation", { name: label })).getAllByRole("link");

test.each([
  ["en", "Main", ["Discover", "For shelters", "For sponsors", "How it works", "EN English", "BM Bahasa Melayu", "Donate"]],
  ["ms", "Utama", ["Teroka", "Untuk pusat perlindungan", "Untuk penaja", "Cara ia berfungsi", "EN English", "BM Bahasa Melayu", "Derma"]],
] as const)("in %s, the header has the artifact links in the visual order, and no Theme select", (locale, label, names) => {
  renderShell(locale, `/${locale}`);
  const links = linksOf(label);
  expect(links.map((link) => link.textContent)).toEqual(names);
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    ["", "/shelters", "/sponsors", "#how", "", "", "#campaigns"].map((path, index) =>
      index === 4 ? "/en" : index === 5 ? "/ms" : `/${locale}${path}`,
    ),
  );
  expect(within(screen.getByRole("banner")).queryByRole("combobox")).toBeNull();
});

test.each([
  ["/en/sponsors", ["For sponsors"]],
  ["/en/help", []],
])("on %s, only the current page link and the current language have aria-current", (pathname, pages) => {
  renderShell("en", pathname);
  const current = linksOf("Main").filter((link) => link.getAttribute("aria-current") === "page");
  expect(current.map((link) => link.textContent)).toEqual([...pages, "EN English"]);
});
