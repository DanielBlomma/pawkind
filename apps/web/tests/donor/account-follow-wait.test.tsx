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

test("the alert stays while a new save waits for the API, and goes only after a good save", async () => {
  let answer: (saved: boolean) => void = () => {};
  mocks.setFollow.mockResolvedValueOnce(false).mockReturnValueOnce(new Promise<boolean>((resolve) => (answer = resolve)));
  renderIn("en", <Controlled followed={false} />);
  await push();
  fireEvent.click(button());
  expect(screen.getByRole("alert").textContent).toBe(en.Donor.followError);
  await act(async () => answer(true));
  expect(screen.queryByRole("alert")).toBeNull();
});
