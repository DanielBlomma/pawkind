import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { findCampaignView } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { inEn, receipt, submit, t } from "./accountSetup";

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), setFollow: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ donorSignUp: mocks.signUp, setFollow: mocks.setFollow, claimReceipt: vi.fn() }));
const { ReceiptNext } = await import("../../components/ReceiptNext");
afterEach(() => [cleanup(), vi.clearAllMocks()]);

const view = findCampaignView("milo-vaccines")!;
const toggle = () => screen.getByRole("button", { pressed: false });
const signUp = { claimed: true, followSaved: false };

test("a Follow that the sign-up did not save shows one alert at Follow until a save of the toggle succeeds", async () => {
  mocks.signUp.mockResolvedValue(signUp);
  const { rerender } = renderIn("en", <ReceiptNext view={view} receipt={receipt} />);
  await submit("d@example.org", "a long password");
  // The page loads the role again: the donor gets the toggle of the account.
  rerender(inEn(<ReceiptNext view={view} receipt={receipt} login={{ role: "donor", followed: false }} />));
  expect(screen.getByRole("alert").textContent).toBe(t.followError);
  mocks.setFollow.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await act(async () => fireEvent.click(toggle()));
  expect(screen.getByRole("alert").textContent).toBe(t.followError);
  await act(async () => fireEvent.click(toggle()));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("button", { pressed: true })).toBeTruthy();
  expect(mocks.setFollow.mock.calls).toEqual([["milo-vaccines", true], ["milo-vaccines", true]]);
});
