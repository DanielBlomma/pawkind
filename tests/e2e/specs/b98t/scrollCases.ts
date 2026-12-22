import type { Page } from "@playwright/test";

import { messages } from "../campaignText";

/** B-103: the setting modes of the scroll test, as the checkbox labels in Settings. */
export const modes = [
  ["Larger text and Simplified view", ["largeTextLabel", "simplifiedLabel"]],
  ["Larger text", ["largeTextLabel"]],
  ["Simplified view", ["simplifiedLabel"]],
] as const;

/** A long page: the start at its bottom. */
export const long = "/campaigns/milo-vaccines";

/** The header page links with their paths, and "other", the EN/BM link of the other language. */
export const links = [["brand", "/"], ["discover", "/"], ["shelters", "/shelters"], ["sponsors", "/sponsors"], ["other", ""]] as const;

/** The header link of the key, and the URL that it must open from a page with the path "from". */
export function headerLink(page: Page, locale: "en" | "ms", [key, path]: (typeof links)[number]) {
  const { Header, Nav } = messages(locale);
  const header = page.getByRole("banner");
  const other = locale === "en" ? "ms" : "en";
  if (key === "other") return { link: header.locator(`a[hreflang="${other}"]`), to: (from: string) => `/${other}${from}` };
  const name = key === "brand" ? Header.brand : Nav[key];
  const url = `/${locale}${path === "/" ? "" : path}`;
  return { link: header.getByRole("link", { name, exact: true }), to: () => url };
}
