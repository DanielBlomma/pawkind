import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderShell } from "./renderShell";

afterEach(cleanup);

const messages = { en, ms };

test("the language links keep the current page and have their own lang", () => {
  renderShell("ms", "/ms/help");
  const nav = screen.getByRole("navigation", { name: "Bahasa" });
  const english = within(nav).getByRole("link", { name: "EN English" });
  const malay = within(nav).getByRole("link", { name: "BM Bahasa Melayu" });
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
  const footer = screen.getByRole("contentinfo");
  const path = pathname.slice(3);
  expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    `/en${path}?amount=25.5`,
    `/ms${path}?amount=25.5`,
  ]);
  const other = locale === "en" ? "ms" : "en";
  const link = within(footer).getByRole("link", { name: messages[locale].Languages[other] });
  expect(link.getAttribute("href")).toBe(`/${other}${path}?amount=25.5`);
  expect(link.getAttribute("lang")).toBe(other);
});
