import { vi } from "vitest";

const { care, fetchKit, link, postText, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { renderKit, toggle } from "./helpers";

const other = { en: "ms", ms: "en" } as const;
beforeEach(() => fetchKit.mockReset());
afterEach(cleanup);

test.each([
  ["en", "en", ["In English", "In Bahasa Melayu"]],
  ["ms", "ms", ["Dalam Bahasa Melayu", "Dalam bahasa Inggeris"]],
] as const)("a shelter in %s gets its language first (page %s), with one post for each network", async (first, page, headings) => {
  fetchKit.mockResolvedValue(readyKit(first));
  renderKit(page);
  await toggle(true);
  const groups = await screen.findAllByRole("region");
  expect(groups.map((group) => within(group).getByRole("heading", { level: 4 }).textContent)).toEqual(headings);
  groups.forEach((group, index) => {
    const locale = index === 0 ? first : other[first];
    const posts = within(group).getAllByRole("listitem");
    expect(posts.map((post) => within(post).getByRole("heading", { level: 5 }).textContent)).toEqual(["Facebook", "Instagram", "TikTok"]);
    posts.forEach((post, n) => {
      const network = ["facebook", "instagram", "tiktok"][n];
      const text = post.querySelector(".share-kit-text")!;
      expect([text.getAttribute("lang"), text.textContent]).toEqual([locale, postText(network, locale, first)]);
      // The care need keeps the shelter language, also in a post of the other language.
      const span = text.querySelector("span")!;
      expect([span.getAttribute("lang"), span.textContent]).toEqual([first, care[first]]);
      const url = link(locale, network);
      expect(within(post).getByRole("link", { name: url }).getAttribute("href")).toBe(url);
    });
  });
});
