import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { animal, receipt, saved, submit, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), claim: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: mocks.signUp, claimReceipt: mocks.claim }));
const { ReceiptAccount } = await import("../../components/donor/ReceiptAccount");

beforeEach(() => localStorage.setItem("pawkind-follows", '["milo"]'));
afterEach(() => [cleanup(), localStorage.clear(), vi.clearAllMocks()]);
const props = { receipt, animal, onFollowSaved: vi.fn() };

test("a sign-up sends the receipt, the token and the follow, then shows the result with the focus", async () => {
  mocks.signUp.mockResolvedValue(saved);
  renderIn("en", <ReceiptAccount role="none" {...props} />);
  await submit(" d@example.org ", "a long password");
  const { reference, campaignId } = receipt;
  const tab = { reference, claimToken: "tok", campaignId, follow: true };
  expect(mocks.signUp.mock.calls).toEqual([["d@example.org", "a long password", tab]]);
  expect(props.onFollowSaved.mock.calls).toEqual([[true]]);
  expect(screen.getByRole("status").textContent).toBe(t.done);
  expect(document.activeElement?.className).toBe("donor-done");
  expect(screen.getByRole("link", { name: t.myAnimalsLink }).getAttribute("href")).toMatch("/en/my-animals");
  expect(screen.queryByRole("textbox")).toBeNull();
});
