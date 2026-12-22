import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { confirmButton, confirmProps, ok, payButton, setUpReview } from "./confirmSetup";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), record: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
}));
vi.mock("../../lib/recordDonation", () => ({ recordDonation: mocks.record }));
const { ConfirmDonation } = await import("../../components/ConfirmDonation");
setUpReview(mocks);

const disabled = () => screen.getAllByRole("radio").map((radio) => (radio as HTMLInputElement).disabled);

/** The answer of the first push is lost. The retry must send the same method and key, so the API gives the same receipt. */
test.each(["duitnow_qr", "card"] as const)("%s: after a lost answer, the method is locked and the retry sends it again", async (method) => {
  mocks.record.mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValueOnce(ok);
  renderIn("en", <ConfirmDonation {...confirmProps} method={method} />);
  expect(disabled()).toEqual([false, false]);
  await act(async () => fireEvent.click(confirmButton(payButton[method])));
  expect(screen.getByRole("alert")).toBeDefined();
  expect(disabled()).toEqual([true, true]);
  expect(new URLSearchParams(window.location.search).get("method")).toBe(method);

  await act(async () => fireEvent.click(confirmButton(payButton[method])));
  const [first, second] = mocks.record.mock.calls;
  expect(second.slice(2, 4)).toEqual(first.slice(2, 4));
  expect(first[2]).toBe(method);
  expect(mocks.replace).toHaveBeenCalledTimes(1);
});
