import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { searchMock } from "./searchMock";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(cleanup);

const cards = () => screen.getAllByRole("listitem");
const change = (role: "combobox" | "searchbox", name: string, value: string) =>
  fireEvent.change(screen.getByRole(role, { name }), { target: { value } });

test("each change asks the API with the search and all filters, and the list shows the answer", async () => {
  renderIn("en", <BrowsePage initial={campaignViews} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe(`${campaigns.length} campaigns found`);

  change("combobox", "Animal", "cat");
  await waitFor(() => expect(status.textContent).toBe("3 campaigns found"));
  expect(cards()).toHaveLength(3);

  change("combobox", "Location", "penang");
  await waitFor(() => expect(status.textContent).toBe("1 campaign found"));
  expect(within(cards()[0]).getByRole("link").textContent).toBe("Eye treatment for Rimau");

  change("combobox", "Location", "");
  change("combobox", "Type of help", "sterilisation");
  change("searchbox", "Search campaigns", "oyen");
  await waitFor(() => expect(status.textContent).toBe("1 campaign found"));
  expect(searchMock).toHaveBeenLastCalledWith({ query: "oyen", species: "cat", location: "", cause: "sterilisation" }, "en");
});
