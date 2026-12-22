import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { findCampaignView } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { receipt, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: vi.fn(), setFollow: vi.fn(), claimReceipt: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh: mocks.refresh }),
}));
const { ReceiptNext } = await import("../../components/ReceiptNext");
afterEach(cleanup);
const view = findCampaignView("milo-vaccines")!;

test("without the follow of the account, the receipt shows an alert and Try again, not a toggle", () => {
  renderIn("en", <ReceiptNext view={view} receipt={receipt} login={{ role: "donor", followed: null }} />);
  expect(screen.getByRole("alert").textContent).toContain(t.followLoadError);
  expect(screen.queryByRole("button", { pressed: false })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: t.retry }));
  expect(mocks.refresh).toHaveBeenCalledTimes(1);
});
