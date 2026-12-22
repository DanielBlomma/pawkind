import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { firstCards, seeAll } from "./seeAll";

afterEach(cleanup);

const cards = () => screen.getAllByRole("listitem");

test("See all shows all cards in the API order and moves the focus to the first new card", () => {
  renderIn("en", <BrowsePage initial={campaignViews} />);
  const names = () => cards().map((card) => within(card).getByRole("link").textContent);
  const first = names();
  expect(screen.getByRole("button", { name: `See all ${campaigns.length} campaigns` })).toBeDefined();
  seeAll();
  expect(names().slice(0, firstCards)).toEqual(first);
  expect(document.activeElement).toBe(within(cards()[firstCards]).getByRole("link"));
  expect(screen.queryByRole("button", { name: /See all/ })).toBeNull();
});
