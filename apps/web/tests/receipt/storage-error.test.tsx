import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import en from "../../messages/en.json";
import { renderIn } from "../helpers/renderIn";
import { apiReceipt, confirmButton, keyInUrl, ok, setUpReview, storedReceipts } from "./confirmSetup";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), record: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
}));
vi.mock("../../lib/recordDonation", () => ({ recordDonation: mocks.record }));
const { ConfirmDonation } = await import("../../components/ConfirmDonation");
setUpReview(mocks);

test("when the browser does not keep the receipt, an alert shows, and a retry with the same key keeps one receipt", async () => {
  mocks.record.mockResolvedValue(ok);
  sessionStorage.setItem("pawkind-visit", "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80"); // The receipt is the first write.
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  renderIn("en", <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  await act(async () => fireEvent.click(confirmButton()));
  expect(screen.getByRole("alert").textContent).toBe(en.Donate.confirmError);
  expect(mocks.replace).not.toHaveBeenCalled();

  setItem.mockRestore();
  await act(async () => fireEvent.click(confirmButton()));
  expect(mocks.record.mock.calls.map((call) => call[2])).toEqual([keyInUrl(), keyInUrl()]);
  expect(storedReceipts()).toEqual([expect.objectContaining({ reference: apiReceipt.reference })]);
  expect(mocks.replace).toHaveBeenCalledTimes(1);
});
