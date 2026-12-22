import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

import { parseReceipts, receiptsKey } from "../../lib/receipts";
import type { DonationResult } from "../../lib/recordDonation";

/** The receipt of the API for RM 20 to Milo, created at 08:00 UTC on 18 December 2026. */
export const apiReceipt = {
  reference: "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80",
  campaignId: "milo-vaccines",
  amount: 20,
  createdAt: "2026-12-18T08:00:00Z",
};
export const ok: DonationResult = { receipt: apiReceipt };

export const storedReceipts = () => Object.values(parseReceipts(sessionStorage.getItem(receiptsKey)));
export const keyInUrl = () => new URLSearchParams(window.location.search).get("key");
export const confirmButton = (name = "Confirm simulated donation") => screen.getByRole("button", { name });
/** The button text of each method in en. */
export const payButton = { duitnow_qr: "I have paid (simulated)", card: "Confirm simulated donation" } as const;
/** The props of the payment step of RM 20 to Milo, with the simulated card (the path before B-120). */
export const confirmProps = { campaignId: "milo-vaccines", campaign: "Vaccines for Milo", amount: 20, method: "card", locked: false } as const;

/** Clears the tab and opens the review page of RM 20 before each test. */
export function setUpReview(mocks: { replace: ReturnType<typeof vi.fn>; record: ReturnType<typeof vi.fn> }) {
  beforeEach(() => {
    mocks.replace.mockClear();
    mocks.record.mockReset();
    sessionStorage.clear();
    window.history.replaceState(null, "", "/en/campaigns/milo-vaccines/donate/review?amount=20");
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });
}
