import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { apiView } from "../api-pages/apiView";
import { text } from "../helpers/renderIn";
import { api, renderDiscover } from "./page";

afterEach(cleanup);

test("Chapter 02 shows the featured campaign of the API, amounts and newest update", async () => {
  api.list.mockResolvedValue([apiView]);
  api.campaign.mockResolvedValue(apiView);
  await renderDiscover("en");
  expect(api.campaign).toHaveBeenCalledWith("milo-vaccines", expect.any(Number));
  expect(screen.getByText("Chapter 02 – API Shelter")).toBeDefined();
  const featured = within(document.querySelector<HTMLElement>(".discover-featured")!);
  expect(featured.getByRole("heading", { level: 2 }).textContent).toBe("API only campaign");
  const progress = document.querySelectorAll(".discover-progress .campaign-progress-text");
  expect(text(progress[0])).toBe("RM 111 raised of RM 777 (14%)");
  expect(screen.getByText("Latest update · 1 December 2026")).toBeDefined();
  expect(screen.getByText("Need verified by: API verification")).toBeDefined();
  expect(featured.getByRole("link").getAttribute("href")).toBe("/en/campaigns/api-only/donate");
});

test("a featured campaign without an update has no update card", async () => {
  api.list.mockResolvedValue([apiView]);
  api.campaign.mockResolvedValue({ ...apiView, campaign: { ...apiView.campaign, updates: [] } });
  await renderDiscover("ms");
  expect(document.querySelector(".discover-featured h2")?.textContent).toBe("Kempen API sahaja");
  expect(document.querySelector(".discover-update")).toBeNull();
});

test.each([null, "not-found"])("when the featured campaign is %s, there is no Chapter 02", async (answer) => {
  api.list.mockResolvedValue([apiView]);
  api.campaign.mockResolvedValue(answer);
  await renderDiscover("en");
  expect(screen.queryByText(/^Chapter 02/)).toBeNull();
  expect(screen.queryByRole("link", { name: /^Donate to/ })).toBeNull();
});
