import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";

import en from "../../messages/en.json";
import { renderIn } from "../helpers/renderIn";

const mocks = vi.hoisted(() => ({ setFollow: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ setFollow: mocks.setFollow }));
const { AccountFollow } = await import("../../components/AccountFollow");
afterEach(() => [cleanup(), vi.clearAllMocks(), localStorage.clear()]);

const button = () => screen.getByRole("button");

/** The toggle with the follow error state of ReceiptNext. */
function Controlled({ followed }: { followed: boolean }) {
  const [failed, setFailed] = useState(false);
  return <AccountFollow {...{ campaignId: "milo-vaccines", animal: "Milo", followed, failed }} onSaved={(ok) => setFailed(!ok)} />;
}
const push = () => act(async () => fireEvent.click(button()));

test("the toggle saves the follow in the account, not in localStorage", async () => {
  mocks.setFollow.mockResolvedValue(true);
  renderIn("en", <Controlled followed={false} />);
  expect(button().getAttribute("aria-pressed")).toBe("false");
  await push();
  expect(button().getAttribute("aria-pressed")).toBe("true");
  await push();
  expect(mocks.setFollow.mock.calls).toEqual([["milo-vaccines", true], ["milo-vaccines", false]]);
  expect(button().getAttribute("aria-pressed")).toBe("false");
  expect(localStorage.getItem("pawkind-follows")).toBeNull();
});

test("a failed save keeps the state of the account and shows an alert", async () => {
  mocks.setFollow.mockResolvedValue(false);
  renderIn("en", <Controlled followed />);
  await push();
  expect(button().getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("alert").textContent).toBe(en.Donor.followError);
});
