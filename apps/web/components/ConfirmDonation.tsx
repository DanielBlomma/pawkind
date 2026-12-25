"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { PaymentMethod } from "../lib/paymentMethod";
import { useHydrated } from "../lib/useHydrated";
import { DuitNowPanel } from "./DuitNowPanel";
import { PaymentMethodChoice } from "./PaymentMethodChoice";
import { useConfirmDonation } from "./useConfirmDonation";

const errorText = {
  rejected: "apiRejected",
  tooMany: "apiTooMany",
  unavailable: "apiUnavailable",
  storage: "confirmError",
} as const;

/** lang: the language of the campaign name when the page has another one. */
type Props = { campaignId: string; campaign: string; lang?: string; amount: number; method: PaymentMethod; locked: boolean };

/**
 * The payment step of the review page: the method choice (DuitNow QR first), the demo QR code, and the button that
 * sends the donation to the API and opens the receipt.
 */
export function ConfirmDonation({ campaignId, campaign, lang, amount, ...start }: Props) {
  const t = useTranslations("Donate");
  const hydrated = useHydrated();
  const [method, setMethod] = useState(start.method);
  const { onSubmit, pending, error, locked } = useConfirmDonation(campaignId, amount, method, start.locked);
  const qr = method === "duitnow_qr";

  return (
    <form onSubmit={onSubmit} noValidate>
      <PaymentMethodChoice value={method} disabled={!hydrated || locked} onChange={setMethod} />
      {qr ? <DuitNowPanel campaignId={campaignId} campaign={campaign} lang={lang} amount={amount} /> : null}
      {error ? <StatusMessage tone="danger" title={t(errorText[error])} className="donate-error" /> : null}
      <Button type="submit" disabled={!hydrated} aria-disabled={pending || undefined}>
        {pending ? t("confirming") : t(qr ? "paid" : "confirm")}
      </Button>
    </form>
  );
}
