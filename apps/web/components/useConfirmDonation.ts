"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import { donationIds, keepReceipt } from "../lib/donationSteps";
import type { PaymentMethod } from "../lib/paymentMethod";
import { recordDonation } from "../lib/recordDonation";
import { visitSession } from "../lib/visitSession";

export type ConfirmError = "rejected" | "tooMany" | "unavailable" | "storage";

/**
 * The Confirm action. The review URL gets the method and the key before the API call, so a reload or a retry sends the
 * same method, key and claim token, and the API makes no second record. Then the method is locked. A second push does
 * nothing. router.replace removes the review page from the history: Back goes to the amount step (a new key).
 */
export function useConfirmDonation(campaignId: string, amount: number, method: PaymentMethod, lockedAtStart: boolean) {
  const router = useRouter();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [locked, setLocked] = useState(lockedAtStart);
  const [error, setError] = useState<ConfirmError>();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setLocked(true);
    setError(undefined);
    const { key, token } = donationIds();
    window.history.replaceState(null, "", `?amount=${amount}&method=${method}&key=${key}`);
    const result = await recordDonation(campaignId, amount, method, key, visitSession(), token).catch(() => ({ error: "unavailable" as const }));
    if ("receipt" in result && keepReceipt(result.receipt, token)) {
      router.replace(`/campaigns/${campaignId}/donate/receipt?ref=${result.receipt.reference}`);
      return;
    }
    busy.current = false;
    setPending(false);
    setError("error" in result ? result.error : "storage");
  }

  return { onSubmit, pending, error, locked };
}
