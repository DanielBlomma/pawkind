import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { messages } from "../new-campaign/helpers";
import { confirmButton, setUpReview, storedReceipts } from "../receipt/confirmSetup";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), record: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace }),
}));
vi.mock("../../lib/recordDonation", () => ({ recordDonation: mocks.record }));
const { ConfirmDonation } = await import("../../components/ConfirmDonation");
setUpReview(mocks);

/** B-33: the rate limit of the API gives an alert that a screen reader says, and no receipt. */
test.each(["en", "ms"] as const)("in %s, a donation above the limit shows the too-many alert", async (locale) => {
  mocks.record.mockResolvedValue({ error: "tooMany" });
  renderIn(locale, <ConfirmDonation campaignId="milo-vaccines" amount={20} />);
  await act(async () => fireEvent.click(confirmButton(messages[locale].Donate.confirm)));
  expect(screen.getByRole("alert").textContent).toBe(messages[locale].Donate.apiTooMany);
  expect([mocks.replace.mock.calls, storedReceipts()]).toEqual([[], []]);
});
