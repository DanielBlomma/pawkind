"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { SponsorshipChoice } from "../lib/sponsorship";
import { useHydrated } from "../lib/useHydrated";
import { useConfirmSponsorship } from "./useConfirmSponsorship";

const errorText = {
  rejected: "apiRejected",
  tooMany: "apiTooMany",
  unavailable: "apiUnavailable",
  storage: "confirmError",
} as const;

/** The Confirm button of the sponsorship review page. It records the sponsorship in the API and opens the confirmation. */
export function ConfirmSponsorship({ choice }: { choice: SponsorshipChoice }) {
  const t = useTranslations("Sponsors");
  const hydrated = useHydrated();
  const { onSubmit, pending, error } = useConfirmSponsorship(choice);

  return (
    <form onSubmit={onSubmit} noValidate>
      {error ? <StatusMessage tone="danger" title={t(errorText[error])} className="donate-error" /> : null}
      <Button type="submit" disabled={!hydrated} aria-disabled={pending || undefined}>
        {pending ? t("confirming") : t("confirm")}
      </Button>
    </form>
  );
}
