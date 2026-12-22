import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { animal, receipt, submit, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), claim: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: mocks.signUp, claimReceipt: mocks.claim }));
const { ReceiptAccount } = await import("../../components/donor/ReceiptAccount");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function signUp(result: object) {
  mocks.signUp.mockResolvedValue(result);
  renderIn("en", <ReceiptAccount role="none" receipt={receipt} animal={animal} />);
  await submit("d@example.org", "a long password");
}

test("an email with an account gives the alert with a link to the login, and marks the email", async () => {
  await signUp({ error: "taken" });
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toBe(t.errorTaken + t.logIn);
  expect(screen.getByRole("link", { name: t.logIn }).getAttribute("href")).toBe("/en/shelters/login");
  expect(screen.getByLabelText(t.email).getAttribute("aria-invalid")).toBe("true");
});

test("a failed claim after the sign-up offers Try again with the same reference and token", async () => {
  await signUp({ error: "claimFailed" });
  expect(screen.getByRole("status").textContent).toContain(t.claimFailed);
  mocks.claim.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: t.retry })));
  expect(screen.getByRole("status").textContent).toContain(t.claimFailed);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: t.retry })));
  expect(mocks.claim.mock.calls).toEqual([[receipt.reference, "tok"], [receipt.reference, "tok"]]);
  expect(screen.getByRole("status").textContent).toBe(t.done);
});
