"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import { donationKey } from "../lib/donationSteps";
import { recordSponsorship, type ApiSponsorship } from "../lib/recordSponsorship";
import { choiceQuery, saveSponsorship, type SponsorshipChoice } from "../lib/sponsorship";

export type ConfirmError = "rejected" | "tooMany" | "unavailable" | "storage";

function keep(choice: SponsorshipChoice, { reference, createdAt }: ApiSponsorship): boolean {
  try {
    saveSponsorship(reference, choice, new Date(createdAt));
    return true;
  } catch {
    return false;
  }
}

/**
 * The Confirm action, the same as useConfirmDonation. The review URL gets the key before the API call, so a reload
 * or a retry sends the same key, and the API makes no second record. Back after the confirmation goes to /sponsors.
 */
export function useConfirmSponsorship(choice: SponsorshipChoice) {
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
    window.history.replaceState(null, "", `${choiceQuery(choice)}&key=${key}`);
    const result = await recordSponsorship(choice, key).catch(() => ({
      error: "unavailable" as const,
    }));
    if ("sponsorship" in result && keep(choice, result.sponsorship)) {
      router.replace(`/sponsors/confirmation?ref=${result.sponsorship.reference}`);
      return;
    }
    busy.current = false;
    setPending(false);
    setError("error" in result ? result.error : "storage");
  }

  return { onSubmit, pending, error };
}
