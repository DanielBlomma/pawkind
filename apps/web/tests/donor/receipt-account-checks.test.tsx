import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { animal, field, receipt, submit, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), claim: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: mocks.signUp, claimReceipt: mocks.claim }));
const { ReceiptAccount } = await import("../../components/donor/ReceiptAccount");

beforeEach(() => localStorage.setItem("pawkind-follows", '["milo"]'));
afterEach(() => [cleanup(), localStorage.clear(), vi.clearAllMocks()]);
const props = { receipt, animal, onFollowSaved: vi.fn() };

test("an empty or short input gives an alert and the focus, and no request", async () => {
  renderIn("en", <ReceiptAccount role="none" {...props} />);
  expect(screen.getByRole("heading").textContent).toBe("Keep track of Milo");
  await submit("", "");
  expect(screen.getByRole("alert").textContent).toBe(t.errorEmpty);
  expect(document.activeElement).toBe(field(t.email));
  await submit("d@example.org", "short");
  expect(screen.getByRole("alert").textContent).toBe(t.errorShort);
  expect(mocks.signUp).not.toHaveBeenCalled();
});
