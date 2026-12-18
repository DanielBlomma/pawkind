import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";
import { confirmButton, keyInUrl, ok, setUpReview, storedReceipts } from "./confirmSetup";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), record: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
}));
vi.mock("../../lib/recordDonation", () => ({ recordDonation: mocks.record }));
const { ConfirmDonation } = await import("../../components/ConfirmDonation");
setUpReview(mocks);

test.each([
  ["en", "the API rejects", { error: "rejected" }, en.Donate.apiRejected],
  ["ms", "the API does not answer", { error: "unavailable" }, ms.Donate.apiUnavailable],
  ["en", "the server action fails", new Error("Failed to fetch"), en.Donate.apiUnavailable],
] as const)("in %s, when %s, an alert shows, and a retry sends the same key", async (locale, _, failure, message) => {
  if (failure instanceof Error) mocks.record.mockRejectedValueOnce(failure);
  else mocks.record.mockResolvedValueOnce(failure);
  mocks.record.mockResolvedValueOnce(ok);
  const name = locale === "en" ? "Confirm simulated donation" : "Sahkan derma simulasi";
  renderIn(locale, <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  await act(async () => fireEvent.click(confirmButton(name)));
  expect(screen.getByRole("alert").textContent).toBe(message);
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(storedReceipts()).toEqual([]);

  await act(async () => fireEvent.click(confirmButton(name)));
  expect(mocks.record.mock.calls.map((call) => call[2])).toEqual([keyInUrl(), keyInUrl()]);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(mocks.replace).toHaveBeenCalledTimes(1);
});
