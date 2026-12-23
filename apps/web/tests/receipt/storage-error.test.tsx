import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import en from "../../messages/en.json";
import { renderIn } from "../helpers/renderIn";
import { apiReceipt, confirmButton, confirmProps, keyInUrl, ok, setUpReview, storedReceipts } from "./confirmSetup";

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
  const write = Storage.prototype.setItem;
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
    if (key === "pawkind-receipts") throw new DOMException("full", "QuotaExceededError");
    write.call(this, key, value);
  });
  renderIn("en", <ConfirmDonation {...confirmProps} />);
  await act(async () => fireEvent.click(confirmButton()));
  expect(screen.getByRole("alert").textContent).toBe(en.Donate.confirmError);
  expect(mocks.replace).not.toHaveBeenCalled();

  setItem.mockRestore();
  await act(async () => fireEvent.click(confirmButton()));
  expect(mocks.record.mock.calls.map((call) => call[3])).toEqual([keyInUrl(), keyInUrl()]);
  const [first, second] = mocks.record.mock.calls.map((call) => call[5]);
  expect([second, first]).toEqual([first, expect.stringMatching(/^[0-9a-f-]{36}$/)]); // The same claim token.
  expect(storedReceipts()).toEqual([expect.objectContaining({ reference: apiReceipt.reference })]);
  expect(mocks.replace).toHaveBeenCalledTimes(1);
});
