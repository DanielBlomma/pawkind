import { act, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { localDate } from "../../lib/receipts";
import { renderIn } from "../helpers/renderIn";
import { apiReceipt, confirmButton, confirmProps, keyInUrl, ok, payButton, setUpReview, storedReceipts } from "./confirmSetup";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), record: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
}));
vi.mock("../../lib/recordDonation", () => ({ recordDonation: mocks.record }));
const { ConfirmDonation } = await import("../../components/ConfirmDonation");
setUpReview(mocks);

test.each(["duitnow_qr", "card"] as const)("%s: two clicks send one request; the URL has the key", async (method) => {
  let answer = (value: unknown) => value;
  mocks.record.mockImplementation(() => new Promise((resolve) => (answer = resolve)));
  renderIn("en", <ConfirmDonation {...confirmProps} method={method} />);
  fireEvent.click(confirmButton(payButton[method]));
  fireEvent.click(confirmButton("Confirming…"));
  fireEvent.submit(confirmButton("Confirming…").closest("form")!);
  expect(mocks.record).toHaveBeenCalledTimes(1);
  expect(mocks.record).toHaveBeenCalledWith("milo-vaccines", 20, method, keyInUrl(), expect.any(String));
  expect(window.location.search).toMatch(new RegExp(`^\\?amount=20&method=${method}&key=[0-9a-f-]{36}$`));
  expect(confirmButton("Confirming…").getAttribute("aria-disabled")).toBe("true");

  await act(async () => answer(ok));
  const { reference, campaignId, amount } = apiReceipt;
  expect(storedReceipts()).toEqual([{ reference, campaignId, amount, date: localDate(new Date(apiReceipt.createdAt)) }]);
  expect(mocks.replace).toHaveBeenCalledTimes(1);
  expect(mocks.replace).toHaveBeenCalledWith(`/en/campaigns/milo-vaccines/donate/receipt?ref=${apiReceipt.reference}`);
});
