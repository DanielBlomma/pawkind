import { vi } from "vitest";

const { fetchKit, readyKit } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/shareKitActions", () => ({ fetchShareKit: fetchKit }));

import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { messages, renderKit, toggle } from "./helpers";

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
    const locale = index === 0 ? first : first === "en" ? "ms" : "en";
    const posts = within(group).getAllByRole("listitem");
    expect(posts.map((post) => within(post).getByRole("heading", { level: 5 }).textContent)).toEqual(["Facebook", "Instagram", "TikTok"]);
    posts.forEach((post, n) => {
      const network = ["facebook", "instagram", "tiktok"][n];
      const text = post.querySelector(".share-kit-text")!;
      const link = `http://web.test/${locale}/campaigns/milo-vaccines?src=${network}`;
      expect([text.getAttribute("lang"), text.textContent]).toEqual([locale, `Help Milo (${network}, ${locale}).\nTarget: RM 300\n${link}`]);
      expect(within(post).getByRole("link", { name: link }).getAttribute("href")).toBe(link);
      expect(within(post).getAllByRole("button")).toHaveLength(1);
    });
  });
  expect(screen.getAllByRole("button", { name: messages[page].ShareKit.copy.replace("{network}", "TikTok") })).toHaveLength(2);
});
