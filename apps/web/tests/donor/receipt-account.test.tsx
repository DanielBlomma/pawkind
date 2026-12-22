import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { animal, field, receipt, saved, submit, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), claim: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: mocks.signUp, claimReceipt: mocks.claim }));
const { ReceiptAccount } = await import("../../components/donor/ReceiptAccount");

beforeEach(() => localStorage.setItem("pawkind-follows", '["milo"]'));
afterEach(() => [cleanup(), localStorage.clear(), vi.clearAllMocks()]);

test("an empty or short input gives an alert and the focus, and no request", async () => {
  renderIn("en", <ReceiptAccount role="none" receipt={receipt} animal={animal} />);
  expect(screen.getByRole("heading").textContent).toBe("Keep track of Milo");
  await submit("", "");
  expect(screen.getByRole("alert").textContent).toBe(t.errorEmpty);
  expect(document.activeElement).toBe(field(t.email));
  await submit("d@example.org", "short");
  expect(screen.getByRole("alert").textContent).toBe(t.errorShort);
  expect(mocks.signUp).not.toHaveBeenCalled();
});

test("a sign-up sends the receipt, its token and the local follow, then shows the result with the focus", async () => {
  mocks.signUp.mockResolvedValue(saved);
  renderIn("en", <ReceiptAccount role="none" receipt={receipt} animal={animal} />);
  await submit(" d@example.org ", "a long password");
  const tab = { reference: receipt.reference, claimToken: "tok", campaignId: "milo-vaccines", follow: true };
  expect(mocks.signUp.mock.calls).toEqual([["d@example.org", "a long password", tab]]);
  expect(screen.getByRole("status").textContent).toBe(t.done);
  expect(document.activeElement?.className).toBe("donor-done");
  expect(screen.getByRole("link", { name: t.myAnimalsLink }).getAttribute("href")).toBe("/en/my-animals");
  expect(screen.queryByRole("textbox")).toBeNull();
});
