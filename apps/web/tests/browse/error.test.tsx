import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews } from "../../lib/campaigns";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";
import { searchMock } from "./searchMock";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(cleanup);

test.each([
  ["en", en],
  ["ms", ms],
] as const)("in %s, a failed load shows the error, and Try again asks the API again", async (locale, messages) => {
  renderIn(locale, <BrowsePage initial={null} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe(messages.Browse.loadError);
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.queryByText(messages.Browse.noResults)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: messages.Browse.tryAgain }));
  await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(campaignViews.length));
  expect(screen.queryByRole("button", { name: messages.Browse.tryAgain })).toBeNull();
});

test("a failed search keeps the search text and shows the error", async () => {
  searchMock.mockResolvedValueOnce(null);
  renderIn("en", <BrowsePage initial={campaignViews} />);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search campaigns" }), { target: { value: "milo" } });
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe(en.Browse.loadError));
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("milo");
});
