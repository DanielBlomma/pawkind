import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews } from "../../lib/campaigns";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";
import { router } from "../helpers/router";
import { searchMock } from "./searchMock";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(() => {
  cleanup();
  router.refresh.mockClear();
});

test.each([
  ["en", en],
  ["ms", ms],
] as const)("in %s, a failed load shows the error, and Try again asks the API again", async (locale, { Browse }) => {
  renderIn(locale, <BrowsePage initial={null} />);
  expect(screen.getByRole("status").textContent).toBe(Browse.loadError);
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.queryByText(Browse.noResults)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: Browse.tryAgain }));
  await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(campaignViews.length));
  expect(screen.queryByRole("button", { name: Browse.tryAgain })).toBeNull();
  // The page reads the API again, so the hero and Chapter 01 leave it (B-96).
  expect(router.refresh).toHaveBeenCalledTimes(1);
});

test("a failed chip push keeps the chip selected and shows the error", async () => {
  searchMock.mockResolvedValueOnce(null);
  renderIn("en", <BrowsePage initial={campaignViews} />);
  fireEvent.click(screen.getByRole("button", { name: "Medical care" }));
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe(en.Browse.loadError));
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(router.refresh).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /Medical care/, pressed: true })).toBeDefined();
});
