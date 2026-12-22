import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BrowsePage } from "../../components/BrowsePage";
import { campaignViews, campaigns } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";

vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("./searchMock")).searchMock }));
afterEach(cleanup);

test("the count names the type of help, so the live region changes also when two counts are the same", async () => {
  renderIn("en", <BrowsePage initial={campaignViews} />);
  const status = screen.getByRole("status");
  const count = (cause: string) => campaigns.filter((c) => c.cause === cause).length;
  expect(count("food")).toBe(count("sterilisation"));
  fireEvent.click(screen.getByRole("button", { name: "Food and care" }));
  await waitFor(() => expect(status.textContent).toBe(`${count("food")} campaigns found for Food and care`));
  fireEvent.click(screen.getByRole("button", { name: "Sterilisation" }));
  await waitFor(() => expect(status.textContent).toBe(`${count("food")} campaigns found for Sterilisation`));
});
