import { act, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { confirmButton, confirmProps, ok, setUpReview, storedReceipts } from "./confirmSetup";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), record: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
}));
vi.mock("../../lib/recordDonation", () => ({ recordDonation: mocks.record }));
const { ConfirmDonation } = await import("../../components/ConfirmDonation");
setUpReview(mocks);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("B-119: the donation sends a new claim token, the receipt keeps it, and the URL never has it", async () => {
  mocks.record.mockResolvedValue(ok);
  renderIn("en", <ConfirmDonation {...confirmProps} />);
  await act(async () => fireEvent.click(confirmButton()));
  const token = mocks.record.mock.calls[0][5];
  expect(token).toMatch(uuid);
  expect(storedReceipts()).toEqual([expect.objectContaining({ claimToken: token })]);
  expect(window.location.href).not.toContain(token);
});

test("B-119: a second donation (a new key) gets another claim token", async () => {
  mocks.record.mockResolvedValue({ error: "unavailable" });
  renderIn("en", <ConfirmDonation {...confirmProps} />);
  await act(async () => fireEvent.click(confirmButton()));
  window.history.replaceState(null, "", "?amount=20");
  await act(async () => fireEvent.click(confirmButton()));
  const [first, second] = mocks.record.mock.calls.map((call) => call[5]);
  expect([first, second].every((token) => uuid.test(token)) && first !== second).toBe(true);
});
