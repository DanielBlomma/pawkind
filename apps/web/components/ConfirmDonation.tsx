"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import { confirmationReference, readStoredReceipts, saveReceipt } from "../lib/receipts";

/**
 * The Confirm action of the review page. One confirmation makes one receipt:
 * - a second click or Enter does nothing;
 * - the review URL gets the reference before the receipt is kept, so a reload of the review page or a second try
 *   uses the same reference, and saveReceipt keeps no second receipt;
 * - router.replace removes the review page from the history, so Back goes to the amount step.
 * The amount step opens the review page without a reference, so another donation gets a new reference.
 */
export function ConfirmDonation({ campaignId, amount }: { campaignId: string; amount: number }) {
  const t = useTranslations("Donate");
  const router = useRouter();
  const confirmed = useRef(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmed.current) return;
    confirmed.current = true;
    const donation = { campaignId, amount };
    const fromUrl = new URLSearchParams(window.location.search).get("ref");
    const reference = confirmationReference(readStoredReceipts(), fromUrl, donation);
    // Next.js supports window.history.replaceState. A reload of the review page then keeps the reference.
    window.history.replaceState(null, "", `?amount=${amount}&ref=${reference}`);
    try {
      saveReceipt(reference, donation);
    } catch {
      // The browser does not allow the storage. The donor can try again with the same reference.
      confirmed.current = false;
      setFailed(true);
      return;
    }
    setFailed(false);
    setPending(true);
    router.replace(`/campaigns/${campaignId}/donate/receipt?ref=${reference}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {failed ? <StatusMessage tone="danger" title={t("confirmError")} className="donate-error" /> : null}
      <Button type="submit" aria-disabled={pending || undefined}>
        {pending ? t("confirming") : t("confirm")}
      </Button>
    </form>
  );
}
