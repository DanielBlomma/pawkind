import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";

afterEach(cleanup);

const renderPage = (locale: "en" | "ms") => renderIn(locale, <BrowsePage initial={campaignViews} />);

test("a fully funded campaign shows 100% and a full bar", () => {
  renderPage("en");
  const card = screen.getByRole("link", { name: "Fresh food for Coco" }).closest("li") as HTMLElement;
  expect(within(card).getByText("RM 400 raised of RM 400 (100%)")).toBeDefined();
  expect((card.querySelector(".campaign-bar-fill") as HTMLElement).style.width).toBe("100%");
});
