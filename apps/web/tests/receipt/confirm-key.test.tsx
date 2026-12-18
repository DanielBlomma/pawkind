import { act, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { confirmButton, keyInUrl, ok, setUpReview } from "./confirmSetup";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), record: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
}));
vi.mock("../../lib/recordDonation", () => ({ recordDonation: mocks.record }));
const { ConfirmDonation } = await import("../../components/ConfirmDonation");
setUpReview(mocks);

test.each([
  ["a key in the URL (a reload) is sent again", "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b", true],
  ["a key that is not a uuid is not used", "SIM-AAAA-BBBB", false],
])("%s", async (_, key, same) => {
  mocks.record.mockResolvedValue(ok);
  window.history.replaceState(null, "", `?amount=20&key=${key}`);
  renderIn("en", <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  await act(async () => fireEvent.click(confirmButton()));
  expect(mocks.record.mock.calls[0][2] === key).toBe(same);
  expect(mocks.record.mock.calls[0][2]).toBe(keyInUrl());
});
