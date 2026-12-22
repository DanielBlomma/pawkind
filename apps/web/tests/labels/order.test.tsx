import { cleanup, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import type { CardCampaign } from "../../lib/publicCampaign";
import { seeAll } from "../browse/seeAll";
import { api, renderDiscover } from "../discover/page";
import { view } from "../extra-help/views";

// B-73 K4: no label changes the sequence of the campaigns or hides a campaign. The API order has the campaign with no
// label first and the campaigns with the most labels last.
afterEach(cleanup);

const now = new Date().toISOString();
const data = (id: string, campaign: Partial<CardCampaign>) => {
  const base = view(id);
  return { ...base, campaign: { ...base.campaign, verified: false, raised: 0, target: 100, ...campaign } };
};
const list = [
  data("e", {}),
  data("d", { published_at: now }),
  data("c", { verified: true, published_at: now }),
  data("b", { raised: 80, verified: true, published_at: now }),
  data("a", { needs_extra_help: true, raised: 90, verified: true, published_at: now }),
];

test.each(["en", "ms"] as const)("in %s, Discover shows each campaign of the API in its order", async (locale) => {
  api.list.mockResolvedValue(list);
  await renderDiscover(locale);
  seeAll();
  const cards = [...document.querySelectorAll<HTMLElement>(".browse-list > li")];
  const names = cards.map((card) => within(card).getByRole("heading", { level: 3 }).textContent);
  expect(names).toEqual(["e", "d", "c", "b", "a"].map((id) => (locale === "en" ? `Name ${id}` : `Nama ${id}`)));
  expect(cards.map((card) => card.querySelectorAll(".campaign-labels > li").length)).toEqual([0, 1, 2, 2, 2]);
  expect(document.querySelector(".browse-count")!.textContent).toMatch(/^5 /);
});
