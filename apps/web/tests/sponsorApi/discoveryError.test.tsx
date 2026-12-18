import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../../lib/searchCampaigns", async () => ({ searchCampaigns: (await import("../browse/searchMock")).searchMock }));
const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");
afterEach(cleanup);

test("when the API does not answer, the status and Try again of Discover show, and Try again loads the list", async () => {
  renderIn("ms", <SponsorDiscoveryPage initial={null} />);
  expect(screen.getByText(ms.Browse.loadError).getAttribute("role")).toBe("status");
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.queryByRole("button", { name: ms.Donate.continue })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: ms.Browse.tryAgain }));
  await waitFor(() => expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(1));
  expect(screen.queryByRole("button", { name: ms.Browse.tryAgain })).toBeNull();
});
