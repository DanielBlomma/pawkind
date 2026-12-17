"use client";

import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import {
  choiceQuery,
  readStoredSponsorships,
  saveSponsorship,
  sponsorshipReference,
  type SponsorshipChoice,
} from "../lib/sponsorship";

/**
 * The Confirm action of the sponsorship review page. One confirmation keeps one sponsorship, the same as ConfirmDonation:
 * - a second click or Enter does nothing;
 * - the review URL gets the reference before the sponsorship is kept, so a reload of the review page or a second try
 *   uses the same reference, and saveSponsorship keeps no second sponsorship;
 * - router.replace removes the review page from the history, so Back goes to the discovery page.
 */
export function ConfirmSponsorship({ choice }: { choice: SponsorshipChoice }) {
  const t = useTranslations("Sponsors");
  const router = useRouter();
  const confirmed = useRef(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmed.current) return;
    confirmed.current = true;
    const fromUrl = new URLSearchParams(window.location.search).get("ref");
    const reference = sponsorshipReference(readStoredSponsorships(), fromUrl, choice);
    // Next.js supports window.history.replaceState. A reload of the review page then keeps the reference.
    window.history.replaceState(null, "", `${choiceQuery(choice)}&ref=${reference}`);
    try {
      saveSponsorship(reference, choice);
    } catch {
      // The browser does not allow the storage. The sponsor can try again with the same reference.
      confirmed.current = false;
      setFailed(true);
      return;
    }
    setFailed(false);
    setPending(true);
    router.replace(`/sponsors/confirmation?ref=${reference}`);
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
