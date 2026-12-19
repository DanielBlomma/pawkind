import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { apiView } from "../api-pages/apiView";
import { api, renderDiscover } from "./page";

afterEach(cleanup);

const funded = { ...apiView, campaign: { ...apiView.campaign, id: "funded", raised: 777 } };
const sameShelter = { ...apiView, campaign: { ...apiView.campaign, id: "second" } };

test("the hero counts the open campaigns and the shelters of the API list", async () => {
  api.list.mockResolvedValue([apiView, funded, sameShelter]);
  api.campaign.mockResolvedValue(null);
  await renderDiscover("en");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Every animal deserves a happy ending.");
  const counts = screen.getByRole("list", { name: "PawKind now" });
  expect(within(counts).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    "2 open campaigns",
    "1 shelter",
  ]);
});

test("when the API does not answer, the hero has no counts", async () => {
  api.list.mockResolvedValue(null);
  api.campaign.mockResolvedValue(null);
  await renderDiscover("ms");
  expect(screen.queryByRole("list", { name: "PawKind sekarang" })).toBeNull();
  expect(screen.getByRole("link", { name: "Baca kisah Milo" }).getAttribute("href")).toBe("/ms/campaigns/milo-vaccines");
});

test("each demo photo has a visible Demo label and alt text", async () => {
  api.list.mockResolvedValue([apiView]);
  api.campaign.mockResolvedValue(apiView);
  await renderDiscover("en");
  const photos = document.querySelectorAll(".discover-photo");
  expect(photos).toHaveLength(4);
  for (const photo of photos) {
    expect(photo.querySelector("img")?.getAttribute("alt")).toMatch(/^Demo photo/);
    expect(photo.querySelector(".demo-label")?.textContent).toBe("Demo");
  }
});
