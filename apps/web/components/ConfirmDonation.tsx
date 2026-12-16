"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import { saveReceipt } from "../lib/receipts";

/**
 * The Confirm action of the review page. One confirmation makes one receipt:
 * a second click or Enter does nothing, and router.replace removes the review page from the history,
 * so the browser Back button and a reload never show this button again for the same donation.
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
    let reference: string;
    try {
      reference = saveReceipt({ campaignId, amount }).reference;
    } catch {
      // The browser does not allow the storage. No receipt exists, so the donor can try again.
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
