"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { useHydrated } from "../lib/useHydrated";
import { useConfirmDonation } from "./useConfirmDonation";

const errorText = {
  rejected: "apiRejected",
  tooMany: "apiTooMany",
  unavailable: "apiUnavailable",
  storage: "confirmError",
} as const;

/** The Confirm button of the review page. It sends the donation to the API and opens the receipt. */
export function ConfirmDonation({ campaignId, amount }: { campaignId: string; amount: number }) {
  const t = useTranslations("Donate");
  const hydrated = useHydrated();
  const { onSubmit, pending, error } = useConfirmDonation(campaignId, amount);

  return (
    <form onSubmit={onSubmit} noValidate>
      {error ? <StatusMessage tone="danger" title={t(errorText[error])} className="donate-error" /> : null}
      <Button type="submit" disabled={!hydrated} aria-disabled={pending || undefined}>
        {pending ? t("confirming") : t("confirm")}
      </Button>
    </form>
  );
}
