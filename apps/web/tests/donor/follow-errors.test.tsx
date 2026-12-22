import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { animal, receipt, submit, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), refresh: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: mocks.signUp, claimReceipt: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh: mocks.refresh }),
}));
const { ReceiptAccount } = await import("../../components/donor/ReceiptAccount");
const { FollowUnknown } = await import("../../components/FollowUnknown");
afterEach(() => [cleanup(), vi.clearAllMocks()]);

test("a Follow that the new account did not save gives an alert next to the result", async () => {
  mocks.signUp.mockResolvedValue({ claimed: true, followSaved: false });
  renderIn("en", <ReceiptAccount role="none" receipt={receipt} animal={animal} />);
  await submit("d@example.org", "a long password");
  expect(screen.getByRole("status").textContent).toBe(t.done);
  expect(screen.getByRole("alert").textContent).toBe(t.followError);
});

test("without the follow of the account, the receipt shows an alert and Try again, not a toggle", () => {
  renderIn("en", <FollowUnknown />);
  expect(screen.getByRole("alert").textContent).toContain(t.followLoadError);
  expect(screen.queryByRole("button", { pressed: false })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: t.retry }));
  expect(mocks.refresh).toHaveBeenCalledTimes(1);
});
