import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { animal, receipt, submit, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), claim: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: mocks.signUp, claimReceipt: mocks.claim }));
const { ReceiptAccount } = await import("../../components/donor/ReceiptAccount");

afterEach(() => [cleanup(), vi.clearAllMocks(), sessionStorage.clear()]);

async function signUp(result: object) {
  mocks.signUp.mockResolvedValue(result);
  renderIn("en", <ReceiptAccount role="none" receipt={receipt} animal={animal} onFollowSaved={vi.fn()} />);
  await submit("d@example.org", "a long password");
}

test("a failed claim offers Try again with the same reference and token, also after a reload", async () => {
  await signUp({ claimed: false, followSaved: true });
  expect(screen.getByRole("status").textContent).toContain(t.claimFailed);
  mocks.claim.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: t.retry })));
  expect(screen.getByRole("status").textContent).toContain(t.claimFailed);
  cleanup(); // A reload: the page loads the role of the new login.
  renderIn("en", <ReceiptAccount role="donor" receipt={receipt} animal={animal} onFollowSaved={vi.fn()} />);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: t.retry })));
  expect(mocks.claim.mock.calls).toEqual([[receipt.reference, "tok"], [receipt.reference, "tok"]]);
  expect(screen.getByRole("status").textContent).toBe(t.done);
  cleanup();
  renderIn("en", <ReceiptAccount role="donor" receipt={receipt} animal={animal} onFollowSaved={vi.fn()} />);
  expect(screen.getByText(t.loggedIn)).toBeTruthy(); // No mark after the claim.
});
