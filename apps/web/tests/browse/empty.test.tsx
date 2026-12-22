import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";
import { searchMock } from "./searchMock";
import { firstCards } from "./seeAll";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(cleanup);

test("with no result, the page says so, and the chip All shows all campaigns again", async () => {
  searchMock.mockResolvedValueOnce([]);
  renderIn("ms", <BrowsePage initial={campaignViews} />);
  const status = screen.getByRole("status");
  expect(screen.queryByText(ms.Browse.noResults)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Penyelamatan" }));
  await waitFor(() => expect(status.textContent).toBe("Tiada kempen dijumpai untuk Penyelamatan"));
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.getByText(ms.Browse.noResults)).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Semua" }));
  await waitFor(() => expect(status.textContent).toBe(`${campaigns.length} kempen dijumpai`));
  expect(screen.getAllByRole("listitem")).toHaveLength(firstCards);
  expect(screen.queryByText(ms.Browse.noResults)).toBeNull();
});
