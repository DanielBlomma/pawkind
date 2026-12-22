import { act, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { localDate } from "../../lib/receipts";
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

test("a double click sends one request; the URL has the key before the request", async () => {
  let answer = (value: unknown) => value;
  mocks.record.mockImplementation(() => new Promise((resolve) => (answer = resolve)));
  renderIn("en", <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  fireEvent.click(confirmButton());
  fireEvent.click(confirmButton("Confirming…"));
  fireEvent.submit(confirmButton("Confirming…").closest("form")!);
  expect(mocks.record).toHaveBeenCalledTimes(1);
  expect(mocks.record).toHaveBeenCalledWith("milo-vaccines", 20, keyInUrl(), expect.any(String));
  expect(window.location.search).toMatch(/^\?amount=20&key=[0-9a-f-]{36}$/);
  expect(confirmButton("Confirming…").getAttribute("aria-disabled")).toBe("true");

  await act(async () => answer(ok));
  const { reference, campaignId, amount } = apiReceipt;
  expect(storedReceipts()).toEqual([{ reference, campaignId, amount, date: localDate(new Date(apiReceipt.createdAt)) }]);
  expect(mocks.replace).toHaveBeenCalledTimes(1);
  expect(mocks.replace).toHaveBeenCalledWith(`/en/campaigns/milo-vaccines/donate/receipt?ref=${apiReceipt.reference}`);
});
