import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { seeAll } from "./seeAll";

afterEach(cleanup);

test("a fully funded campaign shows 100% and a full bar", () => {
  renderIn("en", <BrowsePage initial={campaignViews} />);
  seeAll();
  const card = screen.getByRole("link", { name: "Fresh food for Coco" }).closest("li") as HTMLElement;
  expect(card.querySelector(".card-amount")?.textContent?.replace(/\s/g, " ")).toBe("RM 400 of RM 400100%");
  expect((card.querySelector(".card-bar > div") as HTMLElement).style.width).toBe("100%");
});
