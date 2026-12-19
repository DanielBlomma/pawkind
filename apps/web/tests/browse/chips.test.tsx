import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { searchMock } from "./searchMock";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(cleanup);

const chips = () => within(screen.getByRole("group", { name: "Type of help" })).getAllByRole("button");
const pressed = () => chips().filter((b) => b.ariaPressed === "true");

test("All is pressed; one chip per type of help", () => {
  renderIn("en", <BrowsePage initial={campaignViews} />);
  expect(chips().map((b) => b.textContent)).toEqual(["✓All", "Medical care", "Food and care", "Sterilisation", "Rescue"]);
  expect(chips().filter((b) => b.ariaPressed === "false")).toHaveLength(4);
  expect(pressed().map((b) => b.textContent)).toEqual(["✓All"]);
});

test("a pushed chip asks the API for its type of help", async () => {
  renderIn("en", <BrowsePage initial={campaignViews} />);
  const status = screen.getByRole("status");
  fireEvent.click(screen.getByRole("button", { name: "Sterilisation" }));
  const count = campaigns.filter((c) => c.cause === "sterilisation").length;
  await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(count));
  expect(status.textContent).toBe(`${count} campaigns found`);
  expect(searchMock).toHaveBeenLastCalledWith(expect.objectContaining({ cause: "sterilisation" }), "en");
  expect(pressed().map((b) => [b.textContent, b.className])).toEqual([["✓Sterilisation", "pk-button pk-button--primary"]]);

  fireEvent.click(screen.getByRole("button", { name: "All" }));
  await waitFor(() => expect(status.textContent).toBe(`${campaigns.length} campaigns found`));
  expect(pressed().map((b) => b.textContent)).toEqual(["✓All"]);
});
