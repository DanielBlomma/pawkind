import { cleanup, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import type { LabelKey } from "../../lib/campaignLabels";
import { api, renderDiscover } from "../discover/page";
import { view } from "../extra-help/views";

// B-73 K4: no label changes the sequence of the campaigns or hides a campaign. The API order has the campaigns with
// the most labels last and a campaign with no label first.
afterEach(cleanup);

const labelled = (id: string, labels: LabelKey[]) => ({ ...view(id), labels });
const list = [
  labelled("e", []),
  labelled("d", ["new"]),
  labelled("c", ["verifiedNeed", "new"]),
  labelled("b", ["almostThere", "verifiedNeed", "new"]),
  labelled("a", ["needsExtraHelp", "almostThere", "verifiedNeed", "new"]),
];

test.each(["en", "ms"] as const)("in %s, Discover shows each campaign of the API in its order", async (locale) => {
  api.list.mockResolvedValue(list);
  api.campaign.mockResolvedValue(list[4]);
  await renderDiscover(locale);
  const cards = [...document.querySelectorAll<HTMLElement>(".browse-list > li")];
  const names = cards.map((card) => within(card).getByRole("heading", { level: 2 }).textContent);
  expect(names).toEqual(["e", "d", "c", "b", "a"].map((id) => (locale === "en" ? `Name ${id}` : `Nama ${id}`)));
  expect(cards.map((card) => card.querySelectorAll(".campaign-labels > li").length)).toEqual([0, 1, 2, 2, 2]);
  expect(document.querySelector(".browse-count")!.textContent).toMatch(/^5 /);
});
