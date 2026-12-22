import { cleanup, screen } from "@testing-library/react";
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

test("an email with an account gives the alert with a link to the login, and marks the email", async () => {
  await signUp({ error: "taken" });
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toBe(t.errorTaken + t.logIn);
  expect(screen.getByRole("link", { name: t.logIn }).getAttribute("href")).toBe("/en/shelters/login");
  expect(screen.getByLabelText(t.email).getAttribute("aria-invalid")).toBe("true");
});
