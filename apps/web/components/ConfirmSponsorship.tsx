"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import { keepSponsorship } from "../lib/keepSponsorship";
import type { SponsorshipChoice } from "../lib/sponsorship";
import { useHydrated } from "../lib/useHydrated";

/**
 * The Confirm action of the sponsorship review page. One confirmation keeps one sponsorship, the same as ConfirmDonation.
 * A second click or Enter does nothing. router.replace removes the review page from the history, so Back goes to the discovery page.
 */
export function ConfirmSponsorship({ choice }: { choice: SponsorshipChoice }) {
  const t = useTranslations("Sponsors");
  const router = useRouter();
  const hydrated = useHydrated();
  const confirmed = useRef(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmed.current) return;
    confirmed.current = true;
    const reference = keepSponsorship(choice);
    // When the storage fails, the sponsor can try again with the same reference.
    confirmed.current = reference !== null;
    setFailed(reference === null);
    if (reference === null) return;
    setPending(true);
    router.replace(`/sponsors/confirmation?ref=${reference}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {failed ? <StatusMessage tone="danger" title={t("confirmError")} className="donate-error" /> : null}
      <Button type="submit" disabled={!hydrated} aria-disabled={pending || undefined}>
        {pending ? t("confirming") : t("confirm")}
      </Button>
    </form>
  );
}
