import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews } from "../../lib/campaigns";
import en from "../../messages/en.json";
import { renderIn } from "../helpers/renderIn";
import { searchMock } from "./searchMock";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(cleanup);
beforeEach(() => renderIn("en", <BrowsePage initial={campaignViews} />));

const spaces = " ".repeat(1000);
const status = () => screen.getByRole("status").textContent;
const change = (name: string, value: string) =>
  fireEvent.change(screen.getByRole(name === "Animal" ? "combobox" : "searchbox", { name }), { target: { value } });

test.each([
  ["x".repeat(100_000), {}, "No campaigns found"],
  ["%".repeat(70_000), {}, "No campaigns found"],
  ["x".repeat(2_000_000), {}, "No campaigns found"],
  [`${spaces}milo${spaces}`, {}, "1 campaign found"],
  [`${spaces}oyen`, { Animal: "cat" }, "1 campaign found"],
  [`${spaces}oyen`, { Animal: "dog" }, "No campaigns found"],
])("a search text of %#: the API gets no text, and the browser applies the search", async (query, select, shown) => {
  for (const [name, value] of Object.entries(select)) change(name, value);
  change("Search campaigns", query);
  await waitFor(() => expect(status()).toBe(shown));
  const [filters] = searchMock.mock.lastCall ?? [];
  expect(filters).toEqual({ query: "", species: Object.values(select)[0] ?? "", location: "", cause: "" });
});

test("a long search text keeps the load error when the API fails", async () => {
  searchMock.mockResolvedValueOnce(null);
  change("Search campaigns", "x".repeat(1001));
  await waitFor(() => expect(status()).toBe(en.Browse.loadError));
});
