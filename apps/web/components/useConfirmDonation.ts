"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import { donationKey, keepReceipt } from "../lib/donationSteps";
import { recordDonation } from "../lib/recordDonation";
import { visitSession } from "../lib/visitSession";

export type ConfirmError = "rejected" | "tooMany" | "unavailable" | "storage";

/**
 * The Confirm action. The review URL gets the key before the API call, so a reload and Confirm again, or a retry after
 * an error, send the same key, and the API makes no second record. A second push during the call does nothing.
 * router.replace removes the review page from the history, so Back goes to the amount step, which starts a new key.
 */
export function useConfirmDonation(campaignId: string, amount: number) {
  const router = useRouter();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ConfirmError>();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(undefined);
    const key = donationKey();
    // Next.js supports window.history.replaceState. A reload of the review page then keeps the key.
    window.history.replaceState(null, "", `?amount=${amount}&key=${key}`);
    const result = await recordDonation(campaignId, amount, key, visitSession()).catch(() => ({ error: "unavailable" as const }));
    if ("receipt" in result && keepReceipt(result.receipt)) {
      router.replace(`/campaigns/${campaignId}/donate/receipt?ref=${result.receipt.reference}`);
      return;
    }
    busy.current = false;
    setPending(false);
    setError("error" in result ? result.error : "storage");
  }

  return { onSubmit, pending, error };
}
