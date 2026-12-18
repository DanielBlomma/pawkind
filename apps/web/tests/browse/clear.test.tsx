import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(cleanup);

test("with no result, the page says so, and the clear button shows all campaigns again", async () => {
  renderIn("ms", <BrowsePage initial={campaignViews} />);
  const status = screen.getByRole("status");
  expect(screen.queryByRole("button", { name: "Kosongkan carian dan penapis" })).toBeNull();

  fireEvent.change(screen.getByRole("searchbox", { name: "Cari kempen" }), { target: { value: "zebra" } });
  await waitFor(() => expect(status.textContent).toBe("Tiada kempen dijumpai"));
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.getByText(ms.Browse.noResults)).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Kosongkan carian dan penapis" }));
  await waitFor(() => expect(status.textContent).toBe(`${campaigns.length} kempen dijumpai`));
  expect(screen.getAllByRole("listitem")).toHaveLength(campaigns.length);
  expect(screen.getByRole("searchbox", { name: "Cari kempen" })).toBe(document.activeElement);
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
});
